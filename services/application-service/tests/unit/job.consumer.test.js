import test from 'node:test';
import assert from 'node:assert/strict';
import prisma from '../../src/config/prisma.js';
import { handleJobSyncEvent } from '../../src/rabbitmq/jobConsumer.js';

test('handleJobSyncEvent ném lại lỗi DB thay vì nuốt lỗi để RabbitMQ retry/DLQ hoạt động', async () => {
  const originalUpsert = prisma.jobPost.upsert;
  prisma.jobPost.upsert = async () => {
    throw new Error('DB connection lost');
  };

  try {
    await assert.rejects(
      () =>
        handleJobSyncEvent(
          { data: { jobId: 'job-1', title: 'Backend Dev', userId: 'u-1', companyId: 'c-1', status: 'PUBLISHED' } },
          { fields: { routingKey: 'job.created' } }
        ),
      { message: /DB connection lost/ }
    );
  } finally {
    prisma.jobPost.upsert = originalUpsert;
  }
});

test('handleJobSyncEvent đọc đúng x-original-routing-key khi message được retry', async () => {
  const originalUpdateMany = prisma.jobPost.updateMany;
  let captured = null;
  prisma.jobPost.updateMany = async (args) => {
    captured = args;
    return { count: 1 };
  };

  try {
    await handleJobSyncEvent(
      { data: { jobId: 'job-2', status: 'CLOSED' } },
      {
        fields: { routingKey: 'application_job_sync_queue' },
        properties: { headers: { 'x-original-routing-key': 'job.status_changed' } },
      }
    );

    assert.deepEqual(captured, {
      where: { jobId: 'job-2' },
      data: { status: 'CLOSED' },
    });
  } finally {
    prisma.jobPost.updateMany = originalUpdateMany;
  }
});

test('handleJobSyncEvent đánh dấu nonRetryable khi thiếu jobId để đẩy thẳng DLQ', async () => {
  await assert.rejects(
    () => handleJobSyncEvent({ data: {} }, { fields: { routingKey: 'job.created' } }),
    (err) => err?.nonRetryable === true && /jobId/.test(err.message)
  );
});
