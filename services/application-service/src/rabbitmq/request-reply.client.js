import crypto from 'crypto';
import { publish } from '#shared/rabbitmq/publisher.js';
import { consume } from '#shared/rabbitmq/consumer.js';

const isTestEnv = () =>
  process.env.NODE_ENV === 'test' ||
  process.env.npm_lifecycle_event === 'test' ||
  process.execArgv.includes('--test');

export class RequestReplyClient {
  constructor({ exchange, responseQueue, replyTo, serviceName }, { broker = { consume, publish }, shouldSkip = isTestEnv } = {}) {
    this.exchange = exchange;
    this.responseQueue = responseQueue;
    this.replyTo = replyTo;
    this.serviceName = serviceName;
    this.broker = broker;
    this.shouldSkip = shouldSkip;
    this.pendingRequests = new Map();
    this.isConsumerStarted = false;
  }

  async initConsumer(retryCount = 0) {
    if (this.isConsumerStarted || this.shouldSkip()) return;

    try {
      await this.broker.consume({
        exchange: this.exchange,
        exchangeType: 'topic',
        queue: this.responseQueue,
        routingKeys: [this.replyTo],
        handler: async (event) => {
          this.handleResponse(event);
        },
      });

      this.isConsumerStarted = true;
      console.log(`[application-service] ${this.constructor.name} response consumer ready on queue: ${this.responseQueue}`);
    } catch (error) {
      console.warn(`[application-service] Không thể khởi tạo ${this.constructor.name} consumer (lần ${retryCount + 1}):`, error.message);
      if (!this.shouldSkip()) {
        setTimeout(() => this.initConsumer(retryCount + 1), 3000);
      }
    }
  }

  handleResponse(event) {
    const payload = event?.data && typeof event.data === 'object' ? event.data : event;
    const { correlationId, success, data, error } = payload || {};

    if (!correlationId || !this.pendingRequests.has(correlationId)) {
      return;
    }

    const { resolve, reject, timer } = this.pendingRequests.get(correlationId);
    clearTimeout(timer);
    this.pendingRequests.delete(correlationId);

    if (success === false) {
      reject(new Error(error || `Không thể lấy thông tin từ ${this.serviceName}`));
    } else {
      resolve(data);
    }
  }

  /**
   * Gửi message qua Publisher và chờ Consumer nhận phản hồi (Request-Reply RPC qua RabbitMQ)
   */
  async sendRequest(routingKey, messageData, timeoutMs = 2500) {
    if (this.shouldSkip()) {
      return null;
    }

    await this.initConsumer();

    const correlationId = crypto.randomUUID();

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pendingRequests.has(correlationId)) {
          this.pendingRequests.delete(correlationId);
          reject(new Error(`Timeout: ${this.serviceName} không phản hồi sự kiện ${routingKey} sau ${timeoutMs}ms`));
        }
      }, timeoutMs);

      this.pendingRequests.set(correlationId, { resolve, reject, timer });

      this.broker.publish({
        exchange: this.exchange,
        routingKey,
        data: {
          ...messageData,
          correlationId,
          replyTo: this.replyTo,
        },
      }).catch((err) => {
        clearTimeout(timer);
        this.pendingRequests.delete(correlationId);
        reject(err);
      });
    });
  }
}
