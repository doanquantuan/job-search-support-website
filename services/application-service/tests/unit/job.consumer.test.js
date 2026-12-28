import { describe, test, expect, jest, beforeEach, afterEach } from '@jest/globals';

const mockPrisma = {
  jobPost: {
    upsert: jest.fn(),
    updateMany: jest.fn(),
  },
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

const { handleJobSyncEvent, startJobConsumer } = await import('../../src/rabbitmq/jobConsumer.js');

describe('JobConsumer - Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('UT-CONS-01: handleJobSyncEvent đồng bộ job.created và job.updated (bao gồm giá trị mặc định & payload phẳng)', async () => {
    mockPrisma.jobPost.upsert.mockImplementation(async (args) => args.create);

    await handleJobSyncEvent(
      { data: { jobId: 'job-created-1', title: 'Backend Dev', userId: 'u-1', companyId: 'c-1', status: 'PUBLISHED' } },
      { fields: { routingKey: 'job.created' } }
    );

    await handleJobSyncEvent(
      { jobId: 'job-updated-2' },
      { fields: { routingKey: 'job.updated' } }
    );

    expect(mockPrisma.jobPost.upsert).toHaveBeenCalledTimes(2);
    expect(mockPrisma.jobPost.upsert).toHaveBeenNthCalledWith(1, {
      where: { jobId: 'job-created-1' },
      update: { title: 'Backend Dev', recruiterId: 'u-1', companyId: 'c-1', status: 'PUBLISHED' },
      create: { jobId: 'job-created-1', title: 'Backend Dev', recruiterId: 'u-1', companyId: 'c-1', status: 'PUBLISHED' },
    });
    expect(mockPrisma.jobPost.upsert).toHaveBeenNthCalledWith(2, {
      where: { jobId: 'job-updated-2' },
      update: {},
      create: { jobId: 'job-updated-2', title: 'Tin tuyển dụng', recruiterId: null, companyId: null, status: 'OPEN' },
    });
  });

  test('UT-CONS-02: handleJobSyncEvent ném lại lỗi DB thay vì nuốt lỗi để RabbitMQ retry/DLQ hoạt động', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockPrisma.jobPost.upsert.mockRejectedValueOnce(new Error('DB connection lost'));

    await expect(
      handleJobSyncEvent(
        { data: { jobId: 'job-1', title: 'Backend Dev', userId: 'u-1', companyId: 'c-1', status: 'PUBLISHED' } },
        { fields: { routingKey: 'job.created' } }
      )
    ).rejects.toThrow(/DB connection lost/);
  });

  test('UT-CONS-03: handleJobSyncEvent đọc đúng x-original-routing-key khi message được retry', async () => {
    mockPrisma.jobPost.updateMany.mockResolvedValue({ count: 1 });

    await handleJobSyncEvent(
      { data: { jobId: 'job-2', status: 'CLOSED' } },
      {
        fields: { routingKey: 'application_job_sync_queue' },
        properties: { headers: { 'x-original-routing-key': 'job.status_changed' } },
      }
    );

    expect(mockPrisma.jobPost.updateMany).toHaveBeenCalledWith({
      where: { jobId: 'job-2' },
      data: { status: 'CLOSED' },
    });
  });

  test('UT-CONS-04: handleJobSyncEvent đánh dấu nonRetryable khi thiếu payload hoặc jobId và bỏ qua routing key lạ', async () => {
    await expect(
      handleJobSyncEvent({ data: {} }, { fields: { routingKey: 'job.created' } })
    ).rejects.toMatchObject({
      nonRetryable: true,
      message: expect.stringMatching(/jobId/),
    });

    await expect(
      handleJobSyncEvent(null, { fields: { routingKey: 'job.created' } })
    ).rejects.toMatchObject({ nonRetryable: true });

    await handleJobSyncEvent({ data: { jobId: 'job-3' } }, { fields: { routingKey: 'job.deleted' } });
    expect(mockPrisma.jobPost.upsert).not.toHaveBeenCalled();
    expect(mockPrisma.jobPost.updateMany).not.toHaveBeenCalled();
  });

  test('UT-CONS-05: startJobConsumer bỏ qua khởi chạy trong môi trường test', async () => {
    const prevEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    try {
      const res = await startJobConsumer();
      expect(res).toBeUndefined();
    } finally {
      process.env.NODE_ENV = prevEnv;
    }
  });
});
