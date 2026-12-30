import { createConfirmChannel, onRabbitMQReconnect } from './connection.js';
import { extractTraceId, generateTraceId, runWithTraceId, TRACE_HEADER } from '../utils/trace.util.js';

const reconnectUnsubscribers = new Map();

export function getMessageRoutingKey(message, event = null) {
  return (
    message?.properties?.headers?.['x-original-routing-key'] ||
    message?.fields?.routingKey ||
    event?.event ||
    ''
  );
}

function sendToQueueConfirmed(channel, queue, content, options) {
  if (typeof channel.waitForConfirms === 'function') {
    return new Promise((resolve, reject) => {
      channel.sendToQueue(queue, content, options, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
  channel.sendToQueue(queue, content, options);
  return Promise.resolve();
}

function publishConfirmed(channel, exchange, routingKey, content, options) {
  if (typeof channel.waitForConfirms === 'function') {
    return new Promise((resolve, reject) => {
      channel.publish(exchange, routingKey, content, options, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
  channel.publish(exchange, routingKey, content, options);
  return Promise.resolve();
}

export async function consume(options) {
  const {
    exchange,
    exchangeType = 'topic',
    queue,
    routingKeys = [],
    handler,
    prefetch = 1,
    durable = true,
    exclusive = false,
    autoDelete = false,
    enableRetryAndDlq = !exclusive,
    deadLetterExchange = null,
    deadLetterExchangeType = 'topic',
    maxRetryCount = 3,
    retryDelayMs = 2000,
    maxRetryDelayMs = 60000,
    retryDelaysMs = null,
    allowQueueRecreate =
      process.env.RABBITMQ_ALLOW_QUEUE_RECREATE === 'true' || process.env.NODE_ENV !== 'production',
    onChannel = null,
    _isReconnect = false,
  } = options;

  if (!exchange || !queue || typeof handler !== 'function') {
    throw new Error('Thiếu exchange, queue hoặc handler');
  }

  const effectiveRetryDelays = !enableRetryAndDlq
    ? []
    : Array.isArray(retryDelaysMs) && retryDelaysMs.length > 0
      ? retryDelaysMs
      : Array.from({ length: Math.max(0, maxRetryCount) }, (_, idx) =>
          Math.min(retryDelayMs * (2 ** idx), maxRetryDelayMs)
        );
  const effectiveMaxRetries = effectiveRetryDelays.length;

  // Tự động đăng ký khôi phục consumer khi kết nối RabbitMQ phục hồi (chống nhân đôi theo queue)
  if (!_isReconnect) {
    const consumerKey = `${exchange}:${queue}`;
    const prevUnsubscribe = reconnectUnsubscribers.get(consumerKey);
    if (prevUnsubscribe) {
      prevUnsubscribe();
    }
    const unsubscribe = onRabbitMQReconnect(async () => {
      console.log(`[RabbitMQ] Tự động khôi phục consumer trên queue ${queue}...`);
      try {
        await consume({ ...options, _isReconnect: true });
      } catch (err) {
        console.error(`[RabbitMQ] Khôi phục consumer trên queue ${queue} thất bại:`, err.message);
      }
    });
    reconnectUnsubscribers.set(consumerKey, unsubscribe);
  }

  const dlx = enableRetryAndDlq ? (deadLetterExchange || `${exchange}.dlx`) : null;
  const dlq = enableRetryAndDlq ? `${queue}.dlq` : null;
  const retryQueues = effectiveRetryDelays.map((ttl, idx) => ({
    name: `${queue}.retry.${idx + 1}`,
    ttl,
  }));

  let activeChannel = await createConfirmChannel();

  // 1. Cấu hình Dead Letter Exchange (DLX) và Dead Letter Queue (DLQ) nếu bật retry/DLQ
  if (enableRetryAndDlq) {
    await activeChannel.assertExchange(dlx, deadLetterExchangeType, { durable: true });
    await activeChannel.assertQueue(dlq, { durable: true });
    await activeChannel.bindQueue(dlq, dlx, '#');
  }

  // 2. Cấu hình Exchange & Main Queue (hỗ trợ cả durable queue và exclusive auto-delete RPC reply queue)
  await activeChannel.assertExchange(exchange, exchangeType, { durable: true });

  const queueOptions = {
    durable,
    ...(exclusive ? { exclusive: true } : {}),
    ...(autoDelete ? { autoDelete: true } : {}),
    ...(enableRetryAndDlq ? { arguments: { 'x-dead-letter-exchange': dlx } } : {}),
  };

  try {
    await activeChannel.assertQueue(queue, queueOptions);
  } catch (err) {
    const isPreconditionFailed =
      err.message && (err.message.includes('PRECONDITION_FAILED') || err.message.includes('inequivalent arg'));

    if (isPreconditionFailed && allowQueueRecreate) {
      console.warn(`[RabbitMQ] Queue ${queue} bị lệch cấu hình cũ trên broker (${err.message}). Đang tự động tạo lại queue chuẩn...`);
      activeChannel = await createConfirmChannel();
      await activeChannel.deleteQueue(queue).catch(() => {});
      await activeChannel.assertQueue(queue, queueOptions);
      console.log(`[RabbitMQ] Đã tái tạo thành công queue: ${queue}`);
    } else {
      throw err;
    }
  }

  // 3. Cấu hình Tiered Retry Queues (queue-level x-message-ttl theo từng bậc backoff, tránh head-of-line blocking)
  for (const tier of retryQueues) {
    const tierOptions = {
      durable: true,
      arguments: {
        'x-message-ttl': tier.ttl,
        'x-dead-letter-exchange': '',
        'x-dead-letter-routing-key': queue,
      },
    };
    try {
      await activeChannel.assertQueue(tier.name, tierOptions);
    } catch (err) {
      const isPreconditionFailed =
        err.message && (err.message.includes('PRECONDITION_FAILED') || err.message.includes('inequivalent arg'));
      if (isPreconditionFailed && allowQueueRecreate) {
        activeChannel = await createConfirmChannel();
        await activeChannel.deleteQueue(tier.name).catch(() => {});
        await activeChannel.assertQueue(tier.name, tierOptions);
      } else {
        throw err;
      }
    }
  }

  for (const key of routingKeys) {
    await activeChannel.bindQueue(queue, exchange, key);
  }

  await activeChannel.prefetch(prefetch);

  if (typeof onChannel === 'function') {
    onChannel(activeChannel);
  }

  await activeChannel.consume(
    queue,
    async (message) => {
      if (!message) return;

      const rawHeaders = message.properties?.headers || {};
      const originalRoutingKey = getMessageRoutingKey(message);
      const traceId =
        extractTraceId(rawHeaders) ||
        message.properties?.correlationId ||
        generateTraceId();
      const effectiveMessage =
        originalRoutingKey && message.fields?.routingKey !== originalRoutingKey
          ? { ...message, fields: { ...message.fields, routingKey: originalRoutingKey } }
          : message;

      try {
        const event = JSON.parse(message.content.toString());
        const resolvedTraceId =
          (typeof event?.traceId === 'string' && event.traceId.trim()) || traceId;
        await runWithTraceId(resolvedTraceId, () => handler(event, effectiveMessage));
        activeChannel.ack(message);
      } catch (error) {
        const errorMessage = String(error?.message || error).slice(0, 500);
        console.error(
          `[RabbitMQ][traceId=${traceId}] Consumer xử lý message trên queue ${queue} thất bại:`,
          errorMessage
        );

        if (!enableRetryAndDlq) {
          activeChannel.nack(message, false, false);
          return;
        }

        const isNonRetryable = error instanceof SyntaxError || error?.nonRetryable === true;
        const currentRetryCount = Number(rawHeaders['x-retry-count'] || 0);
        const contentType = message.properties?.contentType || 'application/json';
        const originalExchange = rawHeaders['x-original-exchange'] || exchange;

        if (!isNonRetryable && currentRetryCount < effectiveMaxRetries) {
          const nextRetry = currentRetryCount + 1;
          const targetTier = retryQueues[currentRetryCount];
          console.warn(
            `[RabbitMQ][traceId=${traceId}] Đẩy message vào tiered retry queue ${targetTier.name} (lần ${nextRetry}/${effectiveMaxRetries}, TTL ${targetTier.ttl}ms)...`
          );

          try {
            await sendToQueueConfirmed(activeChannel, targetTier.name, message.content, {
              persistent: true,
              contentType,
              correlationId: traceId,
              headers: {
                ...rawHeaders,
                [TRACE_HEADER]: traceId,
                'x-retry-count': nextRetry,
                'x-original-routing-key': originalRoutingKey,
                'x-original-exchange': originalExchange,
                'x-last-error': errorMessage,
              },
            });
            activeChannel.ack(message);
          } catch (retryPublishErr) {
            console.error(
              `[RabbitMQ][traceId=${traceId}] Không thể đẩy message sang retry queue ${targetTier.name}:`,
              retryPublishErr.message
            );
            activeChannel.nack(message, false, false);
          }
        } else {
          console.error(`[RabbitMQ][traceId=${traceId}] Đẩy message vào DLQ: ${dlq}`);
          const dlqHeaders = {
            ...rawHeaders,
            [TRACE_HEADER]: traceId,
            'x-retry-count': currentRetryCount,
            'x-original-routing-key': originalRoutingKey,
            'x-original-exchange': originalExchange,
            'x-failed-queue': queue,
            'x-failed-at': new Date().toISOString(),
            'x-error-message': errorMessage,
            'x-non-retryable': isNonRetryable,
          };

          try {
            await publishConfirmed(activeChannel, dlx, originalRoutingKey || queue, message.content, {
              persistent: true,
              contentType,
              correlationId: traceId,
              headers: dlqHeaders,
            });
            activeChannel.ack(message);
          } catch (dlqPublishErr) {
            console.error(
              `[RabbitMQ][traceId=${traceId}] Publish kèm metadata sang DLX ${dlx} thất bại, fallback nack sang DLQ:`,
              dlqPublishErr.message
            );
            activeChannel.nack(message, false, false);
          }
        }
      }
    },
    { noAck: false }
  );

  const retrySummary = retryQueues.map((t) => `${t.name}(${t.ttl}ms)`).join(', ');
  console.log(
    `[RabbitMQ] Listening on queue: ${queue} (${exclusive ? 'exclusive, autoDelete' : `Retry tiers: ${retrySummary || 'none'}, DLQ: ${dlq}`})`
  );

  return activeChannel;
}

export default { consume, getMessageRoutingKey };