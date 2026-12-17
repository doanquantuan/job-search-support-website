import { expect, jest, test } from '@jest/globals';

const channel = { close: jest.fn() };
const consume = jest.fn().mockResolvedValue(channel);
const closeRabbitMQ = jest.fn();
const processDomainEvent = jest.fn();
jest.unstable_mockModule('#shared/rabbitmq/consumer.js', () => ({ consume }));
jest.unstable_mockModule('#shared/rabbitmq/connection.js', () => ({
  closeRabbitMQ,
  onRabbitMQReconnect: jest.fn(),
}));
jest.unstable_mockModule('../../src/services/notification.service.js', () => ({
  default: { processDomainEvent },
}));

const { startNotificationConsumer, stopNotificationConsumer } =
  await import('../../src/queues/notification.consumer.js');

test('registered broker handler delivers wrapped events and rejects missing recipients', async () => {
  expect(await startNotificationConsumer()).toBe(channel);
  const [{ handler, routingKeys, deadLetterExchange }] = consume.mock.lastCall;
  expect(routingKeys).toContain('application.submitted');
  expect(deadLetterExchange).toBeTruthy();

  const message = { fields: { routingKey: 'application.submitted' } };
  const data = { recipientId: 'recipient-1', eventId: 'event-1' };
  processDomainEvent.mockResolvedValueOnce({ duplicate: true });
  await handler({ data }, message);
  expect(processDomainEvent).toHaveBeenCalledWith({
    eventId: 'event-1',
    event: 'application.submitted',
    recipientId: 'recipient-1',
    data,
  });
  await expect(handler({ data: {} }, message)).rejects.toThrow('recipientId');
  expect(processDomainEvent).toHaveBeenCalledTimes(1);

  await stopNotificationConsumer();
  expect(channel.close).toHaveBeenCalledTimes(1);
  expect(closeRabbitMQ).toHaveBeenCalledTimes(1);
});

test('broker connection failure yields no running consumer', async () => {
  consume.mockRejectedValueOnce(new Error('Broker unavailable'));
  await expect(startNotificationConsumer()).resolves.toBeNull();
});
