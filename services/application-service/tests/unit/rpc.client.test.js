import test from 'node:test';
import assert from 'node:assert/strict';
import { CompanyClient } from '../../src/rabbitmq/companyClient.js';
import { JobClient } from '../../src/rabbitmq/jobClient.js';

test('CompanyClient tạo replyTo và exclusive responseQueue tách biệt cho từng replica instance', () => {
  const replicaA = new CompanyClient();
  const replicaB = new CompanyClient();

  assert.notEqual(replicaA.instanceId, replicaB.instanceId);
  assert.notEqual(replicaA.responseQueue, replicaB.responseQueue);
  assert.notEqual(replicaA.replyTo, replicaB.replyTo);
  assert.match(replicaA.replyTo, /^reply\.application_service\.company\./);
  assert.match(replicaA.responseQueue, /^application_service_company_reply_/);
});

test('JobClient tạo replyTo riêng biệt cho từng replica và chỉ resolve đúng correlationId của instance đó', async () => {
  const replicaA = new JobClient('pod-a');
  const replicaB = new JobClient('pod-b');

  assert.equal(replicaA.replyTo, 'reply.application_service.job.pod-a');
  assert.equal(replicaB.replyTo, 'reply.application_service.job.pod-b');

  let resolvedA = null;
  let resolvedB = null;
  const timerA = setTimeout(() => {}, 10000);
  const timerB = setTimeout(() => {}, 10000);

  replicaA.pendingRequests.set('corr-a', {
    resolve: (v) => { resolvedA = v; },
    reject: () => {},
    timer: timerA,
  });
  replicaB.pendingRequests.set('corr-b', {
    resolve: (v) => { resolvedB = v; },
    reject: () => {},
    timer: timerB,
  });

  // Response thuộc replica A không ảnh hưởng tới replica B
  replicaB.handleResponse({ data: { correlationId: 'corr-a', success: true, data: { jobId: 'j1' } } });
  assert.equal(resolvedB, null);
  assert.equal(replicaB.pendingRequests.has('corr-b'), true);

  replicaA.handleResponse({ data: { correlationId: 'corr-a', success: true, data: { jobId: 'j1' } } });
  assert.deepEqual(resolvedA, { jobId: 'j1' });
  assert.equal(replicaA.pendingRequests.has('corr-a'), false);

  clearTimeout(timerA);
  clearTimeout(timerB);
});
