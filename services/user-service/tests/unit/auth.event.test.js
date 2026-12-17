import { jest } from '@jest/globals';

const consume = jest.fn();
const onReconnect = jest.fn();
const user = { upsert: jest.fn() };
const roles = {
  jobSeeker: { findUnique: jest.fn(), create: jest.fn() },
  recruiter: { findUnique: jest.fn(), create: jest.fn() },
  admin: { findUnique: jest.fn(), create: jest.fn() },
};
const transaction = jest.fn();
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: { $transaction: transaction } }));
jest.unstable_mockModule('#shared/rabbitmq/consumer.js', () => ({ consume }));
jest.unstable_mockModule('#shared/rabbitmq/connection.js', () => ({ onRabbitMQReconnect: onReconnect }));

const { handleUserEvent, startAuthEventConsumer } = await import('../../src/events/auth.event.js');
const reconnect = onReconnect.mock.calls[0][0];
const userId = 'user-1';
const email = 'candidate@example.com';

beforeEach(() => {
  jest.resetAllMocks();
  transaction.mockImplementation((operation) => operation({ user, ...roles }));
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

test.each([
  ['JOB_SEEKER', 'jobSeeker', { userId, jobSeekingStatus: 'LOOKING', profile: { create: { contactEmail: email } } }],
  ['RECRUITER', 'recruiter', { userId, isVerified: false }],
  ['ADMIN', 'admin', { userId }],
])('projects a %s auth event once and refreshes user data on redelivery', async (role, model, data) => {
  roles[model].findUnique.mockResolvedValueOnce(null).mockResolvedValueOnce({ userId });
  const event = { userId, email, role, fullName: ' Example User ', isVerified: true };

  await handleUserEvent(event);
  await handleUserEvent(event);

  expect(user.upsert).toHaveBeenCalledTimes(2);
  expect(user.upsert).toHaveBeenCalledWith({
    where: { id: userId },
    update: { email, fullName: 'Example User', role, isVerified: true },
    create: { id: userId, email, fullName: 'Example User', avatar: null, role, status: 'ACTIVE', isVerified: true },
  });
  expect(roles[model].findUnique).toHaveBeenCalledWith({ where: { userId } });
  expect(roles[model].create).toHaveBeenCalledTimes(1);
  expect(roles[model].create).toHaveBeenCalledWith({ data });
});

test('ignores malformed events with no user identifier', async () => {
  await handleUserEvent({ email });

  expect(transaction).not.toHaveBeenCalled();
});

test('resubscribes to auth events after a RabbitMQ reconnect', async () => {
  await startAuthEventConsumer();
  await reconnect();
  expect(consume).toHaveBeenCalledTimes(2);
  const [subscription] = consume.mock.calls[1];
  expect(subscription).toMatchObject({
    exchange: 'auth_events', exchangeType: 'topic', routingKeys: ['user.verified', 'user.created'],
  });

  await subscription.handler({ data: { userId, email } });

  expect(user.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { id: userId } }));
  expect(roles.jobSeeker.create).toHaveBeenCalledTimes(1);
});
