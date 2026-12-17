import assert from 'node:assert/strict';
import test from 'node:test';
import { RequestReplyClient } from '../../src/rabbitmq/request-reply.client.js';

const config = {
  exchange: 'company_exchange',
  responseQueue: 'application_service_company_response_queue',
  replyTo: 'application.company.response',
  serviceName: 'company-service',
};

test('routes correlated replies to the corresponding pending request', async (t) => {
  t.mock.method(console, 'log', () => {});
  let receiveReply;
  const consume = t.mock.fn(async ({ handler }) => { receiveReply = handler; });
  const publish = t.mock.fn(async ({ data }) => {
    await receiveReply({ data: { correlationId: 'unrelated-id', success: false } });
    await receiveReply({ data: { correlationId: data.correlationId, success: true, data: { companyId: 'company-1' } } });
  });
  const client = new RequestReplyClient(config, { broker: { consume, publish }, shouldSkip: () => false });

  assert.deepEqual(await client.sendRequest('company.get_by_user', { userId: 'user-1' }), { companyId: 'company-1' });

  const [subscription] = consume.mock.calls[0].arguments;
  assert.equal(subscription.queue, config.responseQueue);
  assert.deepEqual(subscription.routingKeys, [config.replyTo]);
  const [message] = publish.mock.calls[0].arguments;
  assert.equal(message.exchange, config.exchange);
  assert.equal(message.routingKey, 'company.get_by_user');
  assert.equal(message.data.replyTo, config.replyTo);
  assert.equal(message.data.userId, 'user-1');
  assert.equal(client.pendingRequests.size, 0);
});

test('rejects failed responses and broker errors without keeping pending requests', async (t) => {
  t.mock.method(console, 'log', () => {});
  let receiveReply;
  const client = new RequestReplyClient(config, {
    shouldSkip: () => false,
    broker: {
      consume: async ({ handler }) => { receiveReply = handler; },
      publish: async ({ routingKey, data }) => {
        if (routingKey === 'unavailable') throw new Error('Broker unavailable');
        return receiveReply({ correlationId: data.correlationId, success: false, error: 'Company missing' });
      },
    },
  });

  await assert.rejects(client.sendRequest('company.get_by_user', {}), /Company missing/);
  await assert.rejects(client.sendRequest('unavailable', {}), /Broker unavailable/);
  assert.equal(client.pendingRequests.size, 0);
});

test('times out a request when the service never replies', async (t) => {
  t.mock.method(console, 'log', () => {});
  const client = new RequestReplyClient(config, {
    shouldSkip: () => false,
    broker: { consume: async () => {}, publish: async () => {} },
  });

  await assert.rejects(client.sendRequest('company.get_by_user', {}, 10), /Timeout: company-service/);
  assert.equal(client.pendingRequests.size, 0);
});
