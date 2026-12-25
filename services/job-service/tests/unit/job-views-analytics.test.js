import { jest } from '@jest/globals';

const publish = jest.fn();
const findById = jest.fn();
const findJobs = jest.fn();
const scopedViews = jest.fn();
const findViews = jest.fn();
const groupViews = jest.fn();

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: {
    jobPost: { findUnique: findById, findMany: findJobs },
    jobViewHistory: { count: scopedViews, findMany: findViews, groupBy: groupViews },
  },
}));
jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({ publish }));
jest.unstable_mockModule('#shared/rabbitmq/consumer.js', () => ({ consume: jest.fn() }));
jest.unstable_mockModule('../../src/rabbitmq/companyConsumer.js', () => ({ default: {} }));

const { default: consumer } = await import('../../src/rabbitmq/jobRequestConsumer.js');

test('uses only the selected jobs for recruiter view totals and charts', async () => {
  const jobId = 'selected';
  const where = { jobId: { in: [jobId] } };
  findJobs.mockResolvedValue([{ jobId, status: 'PUBLISHED' }]);
  scopedViews.mockResolvedValueOnce(3).mockResolvedValueOnce(0);
  findViews.mockResolvedValue([{ jobId, viewedAt: new Date() }]);
  groupViews.mockResolvedValue([{ jobId, _count: { userId: 3 } }]);

  await consumer.handleJobRequest({
    correlationId: 'request-id',
    replyTo: 'analytics-response',
    userId: 'recruiter',
    jobIds: [jobId],
    timeRange: '7d',
  }, { fields: { routingKey: 'job.get_views_analytics' } });

  expect(findById).not.toHaveBeenCalled();
  for (const query of [findJobs, scopedViews, findViews, groupViews]) {
    expect(query).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining(where),
    }));
  }
  expect(publish).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.objectContaining({
      success: true,
      data: expect.objectContaining({ totalCurrentViews: 3, viewsPerJob: { [jobId]: 3 } }),
    }),
  }));
});
