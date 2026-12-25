import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';

async function listen(server, t) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close(error => error ? reject(error) : resolve());
    server.closeAllConnections();
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('gateway forwards Jobs requests and handles CORS for configured frontend', async t => {
  const jobs = await listen(createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({
      url: req.url,
      forwardedOrigin: req.headers.origin ?? null,
      traceId: req.headers['x-trace-id'] ?? null,
    }));
  }), t);
  const origin = 'https://jobloria.example';
  process.env.NODE_ENV = 'test';
  process.env.JOB_SERVICE_URL = jobs;
  process.env.USER_SERVICE_URL = jobs;
  process.env.APPLICATION_SERVICE_URL = jobs;
  process.env.CLIENT_URL = origin;
  process.env.ARCJET_KEY = '';
  const { default: app } = await import('../src/app.js');
  const gateway = await listen(createServer(app), t);

  const path = '/api/v1/jobs?page=1&limit=1';
  const response = await fetch(gateway + path, {
    headers: { Origin: origin, 'x-trace-id': 'trace-gw-001' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), origin);
  assert.equal(response.headers.get('x-trace-id'), 'trace-gw-001');
  assert.deepEqual(await response.json(), {
    url: path,
    forwardedOrigin: null,
    traceId: 'trace-gw-001',
  });

  const generatedRes = await fetch(gateway + path, { headers: { Origin: origin } });
  const generatedTraceId = generatedRes.headers.get('x-trace-id');
  assert.ok(generatedTraceId && generatedTraceId.length >= 16);
  assert.equal((await generatedRes.json()).traceId, generatedTraceId);

  const outsideOrigin = await fetch(gateway + path, { headers: { Origin: 'https://outside.example' } });
  assert.equal(outsideOrigin.ok, false);
  assert.equal(outsideOrigin.headers.get('access-control-allow-origin'), null);

  const privateRoutes = [
    '/api/v1/jobs/internal/recommendation-index',
    '/api/v1/companies/internal/by-recruiter/user-1',
    '/api/v1/job-seekers/internal/match-candidates',
    '/api/v1/applications/internal/check/id/id',
  ];
  for (const privateRoute of privateRoutes) {
    const response = await fetch(gateway + privateRoute);
    assert.equal(response.status, 404, privateRoute);
  }
});
