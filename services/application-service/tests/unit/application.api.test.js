import { closeRabbitMQ } from '#shared/rabbitmq/connection.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import app from '../../src/app.js';
import config from '../../src/config/env.config.js';
import applicationRepository from '../../src/repositories/application.repository.js';

const SEEKER_ID = '11111111-1111-1111-1111-111111111111';
const RECRUITER_ID = '22222222-2222-2222-2222-222222222222';
const JOB_ID = 'jjjjjjjj-jjjj-jjjj-jjjj-jjjjjjjjjjjj';
const APP_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

const seekerToken = jwt.sign(
  { id: SEEKER_ID, email: 'seeker@example.com', role: 'JOB_SEEKER' },
  config.JWT.ACCESS_SECRET,
);

const recruiterToken = jwt.sign(
  { id: RECRUITER_ID, email: 'recruiter@company.com', role: 'RECRUITER' },
  config.JWT.ACCESS_SECRET,
);

test('Application APIs - 401 when no token is provided', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/applications/me`);
    const json = await res.json();

    assert.equal(res.status, 401);
    assert.equal(json.status, 'error');
  } finally {
    server.close();
  }
});

test('Application APIs - 403 when recruiter accesses seeker endpoint', async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/applications/me`, {
      headers: { Authorization: `Bearer ${recruiterToken}` },
    });
    const json = await res.json();

    assert.equal(res.status, 403);
    assert.equal(json.status, 'error');
  } finally {
    server.close();
  }
});

test('POST /api/v1/applications/apply - 201 applies job successfully', async () => {
  const originalFind = applicationRepository.findApplicationBySeekerAndJob;
  const originalCreate = applicationRepository.createApplication;

  applicationRepository.findApplicationBySeekerAndJob = async () => null;
  applicationRepository.createApplication = async (data) => ({
    applicationId: APP_ID,
    ...data,
    applicationStatus: 'APPLIED',
    appliedAt: new Date().toISOString(),
  });

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/applications/apply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${seekerToken}`,
      },
      body: JSON.stringify({
        jobId: JOB_ID,
        cvUrl: 'https://r2.example.com/cv.pdf',
        cvTitle: 'Senior Fullstack CV',
        coverLetter: 'Tôi có 5 năm kinh nghiệm...',
      }),
    });
    const json = await res.json();

    assert.equal(res.status, 201);
    assert.equal(json.status, 'success');
    assert.equal(json.data.applicationId, APP_ID);
    assert.equal(json.data.cvUrl, 'https://r2.example.com/cv.pdf');
    assert.equal(json.data.cvTitle, 'Senior Fullstack CV');
  } finally {
    applicationRepository.findApplicationBySeekerAndJob = originalFind;
    applicationRepository.createApplication = originalCreate;
    server.close();
  }
});

test('PATCH /api/v1/applications/:id/status - 200 recruiter updates candidate status', async () => {
  const originalFind = applicationRepository.findApplicationById;
  const originalUpdate = applicationRepository.updateApplicationStatus;

  applicationRepository.findApplicationById = async (id) => ({
    applicationId: id,
    jobSeekerId: SEEKER_ID,
    applicationStatus: 'VIEWED',
    jobPost: { recruiterId: RECRUITER_ID },
  });

  applicationRepository.updateApplicationStatus = async (id, { status }) => ({
    applicationId: id,
    applicationStatus: status,
    updatedAt: new Date().toISOString(),
  });

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/applications/${APP_ID}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${recruiterToken}`,
      },
      body: JSON.stringify({
        status: 'INTERVIEW',
        note: 'Phỏng vấn trực tiếp',
      }),
    });
    const json = await res.json();

    assert.equal(res.status, 200);
    assert.equal(json.status, 'success');
    assert.equal(json.data.applicationStatus, 'INTERVIEW');
  } finally {
    applicationRepository.findApplicationById = originalFind;
    applicationRepository.updateApplicationStatus = originalUpdate;
    server.close();
  }
});

test('PATCH /api/v1/applications/:id/withdraw - 200 seeker withdraws application successfully without body', async () => {
  const originalFind = applicationRepository.findApplicationById;
  const originalWithdraw = applicationRepository.withdrawApplication;

  applicationRepository.findApplicationById = async (id) => ({
    applicationId: id,
    jobSeekerId: SEEKER_ID,
    applicationStatus: 'APPLIED',
  });

  applicationRepository.withdrawApplication = async (id, seekerId, note) => ({
    applicationId: id,
    jobSeekerId: seekerId,
    applicationStatus: 'WITHDRAWN',
    note,
    updatedAt: new Date().toISOString(),
  });

  const server = app.listen(0);
  const { port } = server.address();

  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/applications/${APP_ID}/withdraw`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${seekerToken}`,
      },
    });
    const json = await res.json();

    assert.equal(res.status, 200);
    assert.equal(json.status, 'success');
    assert.equal(json.data.applicationStatus, 'WITHDRAWN');
  } finally {
    applicationRepository.findApplicationById = originalFind;
    applicationRepository.withdrawApplication = originalWithdraw;
    server.close();
  }
});

function localApplicationApi(t) {
  const server = app.listen(0);
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const { port } = server.address();
  return async (path, token, options = {}) => {
    const headers = { ...(token && { Authorization: `Bearer ${token}` }), ...options.headers };
    const response = await fetch(`http://127.0.0.1:${port}/api/v1/applications${path}`, { ...options, headers });
    return { status: response.status, body: await response.json() };
  };
}

test('candidate lists submitted applications without recruiter-only notes', async (t) => {
  const record = {
    applicationId: APP_ID, jobId: JOB_ID, jobSeekerId: SEEKER_ID, applicationStatus: 'INTERVIEW',
    statusHistories: [{ applicationStatus: 'INTERVIEW', note: 'Interview at 10 AM\n[Nội bộ] Recruiter notes' }],
  };
  const list = t.mock.method(applicationRepository, 'findApplicationsByJobSeeker', async () => ({
    data: [record], pagination: { total: 1 },
  }));
  const api = localApplicationApi(t);

  const result = await api('/me?status=interview', seekerToken);

  assert.equal(result.status, 200);
  assert.deepEqual(list.mock.calls[0].arguments, [SEEKER_ID, { status: 'INTERVIEW' }]);
  assert.equal(result.body.data.data[0].lastNote, 'Interview at 10 AM');
  assert.equal(result.body.data.data[0].statusHistories[0].note, 'Interview at 10 AM');
  assert.equal((await api('/me?status=invalid', seekerToken)).status, 400);
});

test('only permits application detail for the candidate or authorized recruiter', async (t) => {
  const data = {
    applicationId: APP_ID, jobSeekerId: SEEKER_ID, applicationStatus: 'APPLIED',
    jobPost: { recruiterId: RECRUITER_ID, title: 'Engineer' },
  };
  t.mock.method(applicationRepository, 'findApplicationById', async () => data);
  const update = t.mock.method(applicationRepository, 'updateApplicationStatus', async () => ({
    ...data, applicationStatus: 'VIEWED',
  }));
  const otherCandidate = jwt.sign({
    id: '99999999-9999-9999-9999-999999999999', role: 'JOB_SEEKER',
  }, config.JWT.ACCESS_SECRET);
  const api = localApplicationApi(t);

  const owned = await api(`/${APP_ID}`, seekerToken);
  assert.equal(owned.status, 200);
  assert.equal(owned.body.data.applicationStatus, 'APPLIED');
  assert.equal((await api(`/${APP_ID}`, otherCandidate)).status, 403);
  assert.equal(update.mock.callCount(), 0);

  const recruiterView = await api(`/${APP_ID}`, recruiterToken);
  assert.equal(recruiterView.status, 200);
  assert.equal(recruiterView.body.data.applicationStatus, 'VIEWED');
  assert.equal(update.mock.calls[0].arguments[1].changedBy, RECRUITER_ID);
});

test('withdrawn applications do not count as already applied', async (t) => {
  const jobId = '33333333-3333-3333-3333-333333333333';
  const lookup = t.mock.method(applicationRepository, 'findApplicationBySeekerAndJob', async () => ({
    applicationId: APP_ID, applicationStatus: 'WITHDRAWN',
  }));
  const api = localApplicationApi(t);

  const result = await api(`/check/${jobId}`, seekerToken);

  assert.equal(result.status, 200);
  assert.equal(result.body.data.hasApplied, false);
  assert.equal(result.body.data.status, 'WITHDRAWN');
  assert.deepEqual(lookup.mock.calls[0].arguments, [SEEKER_ID, jobId]);
});

test('returns recruiter-scoped applications and leaves recruiter notes visible to that role', async (t) => {
  const fetchApplications = t.mock.method(applicationRepository, 'findApplicationsByRecruiter', async () => ({
    data: [{ applicationId: APP_ID, jobSeekerId: SEEKER_ID, statusHistories: [{ note: '[Nội bộ] Recruiter notes' }] }],
    pagination: { total: 1 },
  }));
  const api = localApplicationApi(t);

  const result = await api('/recruiter/all?status=VIEWED', recruiterToken);

  assert.equal(result.status, 200);
  const [ownerId, query, companyId, isAdmin] = fetchApplications.mock.calls[0].arguments;
  assert.deepEqual([ownerId, { ...query }, companyId, isAdmin], [RECRUITER_ID, { status: 'VIEWED' }, null, false]);
  assert.equal(result.body.data.data[0].lastNote, '[Nội bộ] Recruiter notes');
  assert.equal((await api('/recruiter/all?status=VIEWED', seekerToken)).status, 403);
});

test('preserves interview details and separates recruiter-only notes', async (t) => {
  const application = {
    applicationId: APP_ID, jobSeekerId: SEEKER_ID, applicationStatus: 'VIEWED',
    jobPost: { recruiterId: RECRUITER_ID, title: 'Engineer' },
  };
  t.mock.method(applicationRepository, 'findApplicationById', async () => application);
  const update = t.mock.method(applicationRepository, 'updateApplicationStatus', async (_id, { status, note }) => ({
    ...application, applicationStatus: status, statusHistories: [{ applicationStatus: status, note }],
  }));
  const api = localApplicationApi(t);
  const options = {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      status: 'interview', note: 'Private context',
      interviewDetails: { date: '2026-12-17T09:00:00Z', location: ' Example office ', interviewer: ' Recruiter ' },
    }),
  };

  const result = await api(`/${APP_ID}/status`, recruiterToken, options);

  assert.equal(result.status, 200);
  const [id, mutation] = update.mock.calls[0].arguments;
  assert.equal(id, APP_ID);
  assert.equal(mutation.status, 'INTERVIEW');
  assert.match(mutation.note, /Example office.*Recruiter/);
  assert.ok(mutation.note.endsWith('\n[Nội bộ] Private context'));
});

test.after(async () => {
  await closeRabbitMQ();
});
