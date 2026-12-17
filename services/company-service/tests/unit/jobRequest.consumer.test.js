import { jest } from '@jest/globals';

const consume = jest.fn();
const publish = jest.fn();
const companyRepository = { findById: jest.fn(), findByRecruiterId: jest.fn() };
const findMany = jest.fn();

jest.unstable_mockModule('#shared/rabbitmq/consumer.js', () => ({ consume }));
jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({ publish }));
jest.unstable_mockModule('../../src/repositories/company.repository.js', () => ({ default: companyRepository }));
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: { company: { findMany } } }));

const { default: consumer } = await import('../../src/events/jobRequest.consumer.js');
const company = { companyId: 'company-1', companyName: 'Company 1', province: 'Ha Noi', verificationStatus: 'APPROVED' };
const replyTo = 'jobs.company.reply';
const correlationId = 'request-1';
const receive = (routingKey, data) => consumer.handleJobRequest(
  { data: { correlationId, replyTo, ...data } }, { fields: { routingKey } },
);

beforeEach(() => {
  jest.resetAllMocks();
});

afterEach(() => {
  consumer.isStarted = false;
  jest.restoreAllMocks();
});

test('subscribes once and routes batch company requests to the reply queue', async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  findMany.mockResolvedValue([company]);

  await consumer.start();
  await consumer.start();
  expect(consume).toHaveBeenCalledTimes(1);
  const subscription = consume.mock.calls[0][0];
  expect(subscription.routingKeys).toContain('company.get_batch_by_ids');
  await subscription.handler({
    data: { correlationId, replyTo, companyIds: [company.companyId] },
  }, { fields: { routingKey: 'company.get_batch_by_ids' } });

  expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { companyId: { in: [company.companyId] } } }));
  expect(publish).toHaveBeenCalledWith({
    exchange: 'company_exchange', routingKey: replyTo,
    data: { correlationId, success: true, error: null, data: [company] },
  });
});

test('replies with a public company summary for recruiter and company lookups', async () => {
  const privateRecord = { ...company, documents: [{ fileUrl: 'private/doc.pdf' }] };
  companyRepository.findByRecruiterId.mockResolvedValue(privateRecord);
  companyRepository.findById.mockResolvedValue(privateRecord);

  await receive('company.get_by_user', { userId: 'recruiter-1' });
  await receive('company.get_by_id', { companyId: company.companyId });

  expect(companyRepository.findByRecruiterId).toHaveBeenCalledWith('recruiter-1');
  expect(companyRepository.findById).toHaveBeenCalledWith(company.companyId);
  expect(publish).toHaveBeenCalledTimes(2);
  for (const [reply] of publish.mock.calls) {
    expect(reply.data).toMatchObject({ correlationId, success: true, data: company });
    expect(reply.data.data).not.toHaveProperty('documents');
  }
});

test.each([
  ['company.get_by_user', { userId: 'unknown-user' }],
  ['company.get_by_id', { companyId: 'unknown-company' }],
  ['unknown-routing-key', {}],
])('returns a failure reply for %s without a matching record', async (routingKey, data) => {
  await receive(routingKey, data);

  expect(publish).toHaveBeenCalledWith(expect.objectContaining({
    routingKey: replyTo, data: { correlationId, success: false, error: expect.any(String), data: null },
  }));
});

test('does not send a reply when the request has no reply destination', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});

  await consumer.handleJobRequest({ correlationId }, { fields: { routingKey: 'company.get_by_id' } });

  expect(publish).not.toHaveBeenCalled();
});

test('returns a failure reply when the database lookup throws', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  companyRepository.findById.mockRejectedValue(new Error('Database unavailable'));

  await receive('company.get_by_id', { companyId: company.companyId });

  expect(publish).toHaveBeenCalledWith(expect.objectContaining({
    routingKey: replyTo, data: { correlationId, success: false, error: 'Database unavailable', data: null },
  }));
});
