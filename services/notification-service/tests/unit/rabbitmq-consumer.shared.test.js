import { describe, it, expect, beforeEach, jest } from '@jest/globals';

const reconnectCallbacks = new Set();
const onRabbitMQReconnect = jest.fn((cb) => {
  reconnectCallbacks.add(cb);
  return () => reconnectCallbacks.delete(cb);
});

let mockChannel;
const createConfirmChannel = jest.fn(async () => mockChannel);

jest.unstable_mockModule('#shared/rabbitmq/connection.js', () => ({
  createConfirmChannel,
  onRabbitMQReconnect,
}));

const { consume, getMessageRoutingKey } = await import('#shared/rabbitmq/consumer.js');
const { getCurrentTraceId } = await import('#shared/utils/trace.util.js');
const { evaluateDlqStatus, formatPrometheusMetrics } = await import('#shared/rabbitmq/dlq-monitor.js');

function createMockConfirmChannel() {
  const state = { consumerCallback: null };
  const ch = {
    assertExchange: jest.fn().mockResolvedValue(true),
    assertQueue: jest.fn().mockResolvedValue(true),
    bindQueue: jest.fn().mockResolvedValue(true),
    deleteQueue: jest.fn().mockResolvedValue(true),
    prefetch: jest.fn().mockResolvedValue(true),
    waitForConfirms: jest.fn().mockResolvedValue(true),
    ack: jest.fn(),
    nack: jest.fn(),
    sendToQueue: jest.fn((_queue, _content, _opts, cb) => {
      if (typeof cb === 'function') cb(null);
      return true;
    }),
    publish: jest.fn((_exchange, _rk, _content, _opts, cb) => {
      if (typeof cb === 'function') cb(null);
      return true;
    }),
    consume: jest.fn(async (_queue, cb) => {
      state.consumerCallback = cb;
      return { consumerTag: 'tag-1' };
    }),
    getCallback: () => state.consumerCallback,
  };
  return ch;
}

describe('Shared RabbitMQ Consumer - Retry, Backoff & DLQ', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    reconnectCallbacks.clear();
    mockChannel = createMockConfirmChannel();
  });

  it('khai báo DLX, DLQ, Main Queue và Tiered Retry Queues đúng cấu hình', async () => {
    await consume({
      exchange: 'test_exchange',
      queue: 'test_queue',
      routingKeys: ['job.created'],
      handler: jest.fn(),
    });

    expect(mockChannel.assertExchange).toHaveBeenCalledWith('test_exchange.dlx', 'topic', { durable: true });
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('test_queue.dlq', { durable: true });
    expect(mockChannel.bindQueue).toHaveBeenCalledWith('test_queue.dlq', 'test_exchange.dlx', '#');
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('test_queue', {
      durable: true,
      arguments: { 'x-dead-letter-exchange': 'test_exchange.dlx' },
    });
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('test_queue.retry.1', {
      durable: true,
      arguments: {
        'x-message-ttl': 2000,
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': 'test_queue',
      },
    });
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('test_queue.retry.2', {
      durable: true,
      arguments: {
        'x-message-ttl': 4000,
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': 'test_queue',
      },
    });
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('test_queue.retry.3', {
      durable: true,
      arguments: {
        'x-message-ttl': 8000,
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': 'test_queue',
      },
    });
  });

  it('đẩy sang tiered retry queue tương ứng theo từng bậc backoff và giữ nguyên routingKey gốc', async () => {
    const handler = jest.fn().mockRejectedValue(new Error('DB timeout'));
    await consume({
      exchange: 'job_exchange',
      queue: 'sync_queue',
      routingKeys: ['job.created'],
      maxRetryCount: 3,
      retryDelayMs: 2000,
      handler,
    });

    const msg = {
      fields: { routingKey: 'job.created' },
      properties: { headers: {}, contentType: 'application/json' },
      content: Buffer.from(JSON.stringify({ data: { jobId: 'job-1' } })),
    };

    await mockChannel.getCallback()(msg);

    expect(mockChannel.sendToQueue).toHaveBeenCalledWith(
      'sync_queue.retry.1',
      msg.content,
      expect.objectContaining({
        persistent: true,
        headers: expect.objectContaining({
          'x-retry-count': 1,
          'x-original-routing-key': 'job.created',
          'x-original-exchange': 'job_exchange',
          'x-last-error': 'DB timeout',
        }),
      }),
      expect.any(Function)
    );
    expect(mockChannel.sendToQueue.mock.calls[0][2].expiration).toBeUndefined();
    expect(mockChannel.ack).toHaveBeenCalledWith(msg);
    expect(mockChannel.nack).not.toHaveBeenCalled();

    // Lần retry thứ 2 đẩy sang tier 2 (4000ms) và khôi phục fields.routingKey cho handler
    const retriedMsg = {
      fields: { routingKey: 'sync_queue' },
      properties: {
        headers: {
          'x-retry-count': 1,
          'x-original-routing-key': 'job.created',
        },
        contentType: 'application/json',
      },
      content: msg.content,
    };

    await mockChannel.getCallback()(retriedMsg);

    expect(handler).toHaveBeenLastCalledWith(
      { data: { jobId: 'job-1' } },
      expect.objectContaining({
        fields: expect.objectContaining({ routingKey: 'job.created' }),
      })
    );
    expect(mockChannel.sendToQueue).toHaveBeenLastCalledWith(
      'sync_queue.retry.2',
      retriedMsg.content,
      expect.objectContaining({
        headers: expect.objectContaining({ 'x-retry-count': 2 }),
      }),
      expect.any(Function)
    );
  });

  it('đẩy thẳng sang DLX kèm metadata lỗi khi nonRetryable hoặc quá maxRetryCount', async () => {
    const handler = jest.fn().mockRejectedValue(Object.assign(new Error('Thiếu field bắt buộc'), { nonRetryable: true }));
    await consume({
      exchange: 'notif_exchange',
      queue: 'notif_queue',
      routingKeys: ['auth.password_changed'],
      deadLetterExchange: 'custom_dlx',
      maxRetryCount: 3,
      handler,
    });

    const msg = {
      fields: { routingKey: 'auth.password_changed' },
      properties: { headers: {}, contentType: 'application/json' },
      content: Buffer.from(JSON.stringify({ eventId: 'e-1' })),
    };

    await mockChannel.getCallback()(msg);

    expect(mockChannel.sendToQueue).not.toHaveBeenCalled();
    expect(mockChannel.publish).toHaveBeenCalledWith(
      'custom_dlx',
      'auth.password_changed',
      msg.content,
      expect.objectContaining({
        persistent: true,
        headers: expect.objectContaining({
          'x-error-message': 'Thiếu field bắt buộc',
          'x-failed-queue': 'notif_queue',
          'x-non-retryable': true,
          'x-original-routing-key': 'auth.password_changed',
          'x-failed-at': expect.any(String),
        }),
      }),
      expect.any(Function)
    );
    expect(mockChannel.ack).toHaveBeenCalledWith(msg);
  });

  it('fallback nack(false, false) nếu publish sang DLX thất bại', async () => {
    mockChannel.publish.mockImplementationOnce((_ex, _rk, _c, _o, cb) => cb(new Error('Channel closed')));
    const handler = jest.fn().mockRejectedValue(new Error('Persistent DB failure'));

    await consume({
      exchange: 'ex',
      queue: 'q_fallback',
      routingKeys: ['k'],
      maxRetryCount: 2,
      handler,
    });

    const msg = {
      fields: { routingKey: 'k' },
      properties: { headers: { 'x-retry-count': 2 }, contentType: 'application/json' },
      content: Buffer.from('{}'),
    };

    await mockChannel.getCallback()(msg);

    expect(mockChannel.nack).toHaveBeenCalledWith(msg, false, false);
    expect(mockChannel.ack).not.toHaveBeenCalled();
  });

  it('không nhân đôi reconnect listener khi đăng ký lại cùng một queue', async () => {
    await consume({ exchange: 'ex_dup', queue: 'q_dup', routingKeys: ['a'], handler: jest.fn() });
    await consume({ exchange: 'ex_dup', queue: 'q_dup', routingKeys: ['a'], handler: jest.fn() });

    expect(reconnectCallbacks.size).toBe(1);
  });

  it('không tự deleteQueue khi PRECONDITION_FAILED nếu allowQueueRecreate = false', async () => {
    mockChannel.assertQueue.mockImplementation(async (name) => {
      if (name === 'prod_queue') {
        throw new Error('PRECONDITION_FAILED - inequivalent arg');
      }
      return true;
    });

    await expect(
      consume({
        exchange: 'prod_ex',
        queue: 'prod_queue',
        routingKeys: ['a'],
        allowQueueRecreate: false,
        handler: jest.fn(),
      })
    ).rejects.toThrow('PRECONDITION_FAILED');

    expect(mockChannel.deleteQueue).not.toHaveBeenCalled();
  });

  it('hỗ trợ exclusive auto-delete RPC reply queue mà không tạo DLQ hoặc retry queues', async () => {
    await consume({
      exchange: 'company_exchange',
      queue: 'job_service_company_reply_inst01',
      routingKeys: ['reply.job_service.company.inst01'],
      durable: false,
      exclusive: true,
      autoDelete: true,
      enableRetryAndDlq: false,
      handler: jest.fn(),
    });

    expect(mockChannel.assertQueue).toHaveBeenCalledTimes(1);
    expect(mockChannel.assertQueue).toHaveBeenCalledWith('job_service_company_reply_inst01', {
      durable: false,
      exclusive: true,
      autoDelete: true,
    });
    expect(mockChannel.assertExchange).toHaveBeenCalledTimes(1);
    expect(mockChannel.assertExchange).toHaveBeenCalledWith('company_exchange', 'topic', { durable: true });
    expect(mockChannel.bindQueue).toHaveBeenCalledWith(
      'job_service_company_reply_inst01',
      'company_exchange',
      'reply.job_service.company.inst01'
    );
  });

  it('truyền và giữ nguyên x-trace-id xuyên suốt handler, retry queue và DLQ', async () => {
    let observedTraceId = null;
    const handler = jest.fn(async () => {
      observedTraceId = getCurrentTraceId();
      throw new Error('Downstream timeout');
    });

    await consume({
      exchange: 'trace_ex',
      queue: 'trace_q',
      routingKeys: ['job.created'],
      maxRetryCount: 1,
      handler,
    });

    const msg = {
      fields: { routingKey: 'job.created' },
      properties: { headers: { 'x-trace-id': 'trace-abc-999' }, contentType: 'application/json' },
      content: Buffer.from(JSON.stringify({ data: { jobId: 'j1' } })),
    };

    await mockChannel.getCallback()(msg);

    expect(observedTraceId).toBe('trace-abc-999');
    expect(mockChannel.sendToQueue).toHaveBeenCalledWith(
      'trace_q.retry.1',
      msg.content,
      expect.objectContaining({
        correlationId: 'trace-abc-999',
        headers: expect.objectContaining({ 'x-trace-id': 'trace-abc-999' }),
      }),
      expect.any(Function)
    );
  });

  it('evaluateDlqStatus và formatPrometheusMetrics phát hiện và xuất metric khi DLQ > 0', () => {
    const report = evaluateDlqStatus([
      { name: 'notification_service_queue.dlq', messages: 2, consumers: 0 },
      { name: 'user_service_auth_events.dlq', messages: 0, consumers: 0 },
    ]);
    expect(report.healthy).toBe(false);
    expect(report.totalMessages).toBe(2);
    expect(report.alerts).toHaveLength(1);
    expect(report.alerts[0].name).toBe('notification_service_queue.dlq');

    const prom = formatPrometheusMetrics(report);
    expect(prom).toContain('jobloria_rabbitmq_dlq_messages{queue="notification_service_queue.dlq"} 2');
    expect(prom).toContain('jobloria_rabbitmq_dlq_alerting 1');
  });

  it('getMessageRoutingKey ưu tiên x-original-routing-key rồi mới đến fields.routingKey', () => {
    expect(
      getMessageRoutingKey({
        fields: { routingKey: 'sync_queue' },
        properties: { headers: { 'x-original-routing-key': 'job.updated' } },
      })
    ).toBe('job.updated');

    expect(getMessageRoutingKey({ fields: { routingKey: 'job.created' } })).toBe('job.created');
  });
});
