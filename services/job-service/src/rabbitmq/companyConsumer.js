import crypto from 'crypto';
import { publish } from '#shared/rabbitmq/publisher.js';
import { consume } from '#shared/rabbitmq/consumer.js';
import { createRpcReplyTarget } from '#shared/rabbitmq/rpc.js';
import redis from '../config/redis.js';

const CACHE_TTL_SECONDS = 3600;

export class CompanyMessageBroker {
  constructor(instanceId) {
    this.exchange = 'company_exchange';
    const replyTarget = createRpcReplyTarget('job_service', 'company', instanceId);
    this.instanceId = replyTarget.instanceId;
    this.responseQueue = replyTarget.responseQueue;
    this.replyTo = replyTarget.replyTo;
    this.pendingRequests = new Map();
    this.isConsumerStarted = false;
  }

  async initConsumer(retryCount = 0) {
    if (this.isConsumerStarted) return;

    try {
      await consume({
        exchange: this.exchange,
        exchangeType: 'topic',
        queue: this.responseQueue,
        routingKeys: [this.replyTo],
        durable: false,
        exclusive: true,
        autoDelete: true,
        enableRetryAndDlq: false,
        handler: async (event) => {
          this.handleResponse(event);
        },
      });

      this.isConsumerStarted = true;
      console.log(`[RabbitMQ] Company response consumer ready on exclusive queue: ${this.responseQueue}`);
    } catch (error) {
      console.error(`[RabbitMQ] Không thể khởi tạo Company response consumer (lần ${retryCount + 1}):`, error.message);
      if (process.env.NODE_ENV !== 'test') {
        setTimeout(() => this.initConsumer(retryCount + 1), 3000);
      }
    }
  }

  handleResponse(event) {
    const payload = event.data || event;
    const { correlationId, success, data, error } = payload;

    if (!correlationId || !this.pendingRequests.has(correlationId)) {
      return;
    }

    const { resolve, reject, timer } = this.pendingRequests.get(correlationId);
    clearTimeout(timer);
    this.pendingRequests.delete(correlationId);

    if (success === false) {
      reject(new Error(error || 'Không thể lấy thông tin từ company-service'));
    } else {
      resolve(data);
    }
  }

  async sendRequest(routingKey, messageData, timeoutMs = 2500) {
    await this.initConsumer();

    const correlationId = crypto.randomUUID();

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pendingRequests.has(correlationId)) {
          this.pendingRequests.delete(correlationId);
          reject(new Error(`Timeout: company-service không phản hồi sự kiện ${routingKey} sau ${timeoutMs}ms`));
        }
      }, timeoutMs);

      this.pendingRequests.set(correlationId, { resolve, reject, timer });

      publish({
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

  async getCompanyIdByUserId(userId) {
    const res = await this.sendRequest('company.get_by_user', { userId });
    if (typeof res === 'string') return res;
    return res?.companyId || res?.id;
  }

  async getCompanyById(companyId) {
    if (!companyId) return null;

    if (redis && redis.status === 'ready') {
      try {
        const cached = await redis.get(`cache:company:${companyId}`);
        if (cached) {
          return JSON.parse(cached);
        }
      } catch (err) {
        console.warn(err.message);
      }
    }

    const data = await this.sendRequest('company.get_by_id', { companyId });

    if (data && redis && redis.status === 'ready') {
      try {
        await redis.set(`cache:company:${companyId}`, JSON.stringify(data), 'EX', CACHE_TTL_SECONDS);
      } catch (err) {
        console.warn(err.message);
      }
    }

    return data;
  }

  async getCompanyName(companyId) {
    const res = await this.getCompanyById(companyId);
    if (typeof res === 'string') return res;
    return res?.companyName || res?.name || res?.title;
  }

  async getCompaniesBatch(companyIds) {
    if (!Array.isArray(companyIds) || companyIds.length === 0) return [];

    const uniqueIds = [...new Set(companyIds.filter(Boolean))];
    if (uniqueIds.length === 0) return [];

    const results = [];
    let missingIds = uniqueIds;

    if (redis && redis.status === 'ready') {
      try {
        const cachedCompanies = await redis.mget(uniqueIds.map((id) => `cache:company:${id}`));
        missingIds = uniqueIds.filter((id, index) => {
          const cached = cachedCompanies[index];
          if (!cached) return true;

          try {
            const company = JSON.parse(cached);
            if (company?.companyId !== id) return true;
            results.push(company);
            return false;
          } catch {
            return true;
          }
        });
      } catch {
        // Fall back to RabbitMQ if Redis is unavailable.
      }
    }

    if (missingIds.length === 0) {
      return results;
    }

    try {
      const res = await this.sendRequest('company.get_batch_by_ids', { companyIds: missingIds });
      if (Array.isArray(res)) {
        for (const comp of res) {
          results.push(comp);

          if (redis && redis.status === 'ready' && comp?.companyId) {
            redis.set(`cache:company:${comp.companyId}`, JSON.stringify(comp), 'EX', CACHE_TTL_SECONDS).catch(() => {});
          }
        }
      }
    } catch (err) {
      console.warn('[RabbitMQ] Không thể lấy batch companies:', err.message);
    }

    return results;
  }
}

export default new CompanyMessageBroker();
