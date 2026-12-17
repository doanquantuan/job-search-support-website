import prisma from '../config/prisma.js';
import { RequestReplyClient } from './request-reply.client.js';

class CompanyClient extends RequestReplyClient {
  constructor() {
    super({
      exchange: 'company_exchange',
      responseQueue: 'application_service_company_response_queue',
      replyTo: 'application.company.response',
      serviceName: 'company-service',
    });
    this.cache = new Map(); // key -> { value, expiresAt }
    this.cacheTtlMs = 10 * 60 * 1000; // 10 phút
  }

  _getCached(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return item.value;
  }

  _setCached(key, value) {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + this.cacheTtlMs,
    });
  }

  /**
   * Lấy companyId của recruiter (ưu tiên local DB, sau đó kiểm tra cache, rồi hỏi qua RabbitMQ)
   */
  async getCompanyIdByRecruiter(recruiterId) {
    if (!recruiterId) return null;

    // 1. Kiểm tra local JobPost trước (CQRS Read Model)
    try {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(recruiterId);
      if (isUuid) {
        const localJob = await prisma.jobPost.findFirst({
          where: { recruiterId, companyId: { not: null } },
          select: { companyId: true },
        });
        if (localJob?.companyId) {
          return localJob.companyId;
        }
      }
    } catch (_dbErr) {}

    // 2. Kiểm tra cache trong bộ nhớ
    const cacheKey = `recruiter:${recruiterId}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    // 3. Gửi RabbitMQ request đến company-service
    try {
      const res = await this.sendRequest('company.get_by_user', { userId: recruiterId });
      const companyId = typeof res === 'string' ? res : (res?.companyId || res?.id);
      if (companyId) {
        this._setCached(cacheKey, companyId);
        // Đồng bộ ngược lại các jobPost còn khuyết companyId trong local DB
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(recruiterId);
        if (isUuid) {
          prisma.jobPost.updateMany({
            where: { recruiterId, companyId: null },
            data: { companyId },
          }).catch(() => {});
        }
        return companyId;
      }
    } catch (err) {
      console.warn(`[application-service] RabbitMQ getCompanyIdByRecruiter (${recruiterId}) lỗi:`, err.message);
    }

    return null;
  }

  /**
   * Lấy thông tin chi tiết một công ty theo ID (có cache)
   */
  async getCompanyById(companyId) {
    if (!companyId) return null;

    const cacheKey = `company:${companyId}`;
    const cached = this._getCached(cacheKey);
    if (cached) return cached;

    try {
      const data = await this.sendRequest('company.get_by_id', { companyId });
      if (data) {
        this._setCached(cacheKey, data);
        return data;
      }
    } catch (err) {
      console.warn(`[application-service] RabbitMQ getCompanyById (${companyId}) lỗi:`, err.message);
    }
    return null;
  }

  /**
   * Lấy hàng loạt thông tin công ty theo danh sách companyIds (batch qua RabbitMQ, không bị N+1)
   */
  async getCompaniesBatch(companyIds) {
    if (!Array.isArray(companyIds) || companyIds.length === 0) return [];

    const uniqueIds = [...new Set(companyIds.filter(Boolean))];
    const results = [];
    const missingIds = [];

    for (const id of uniqueIds) {
      const cached = this._getCached(`company:${id}`);
      if (cached) {
        results.push(cached);
      } else {
        missingIds.push(id);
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
          if (comp?.companyId) {
            this._setCached(`company:${comp.companyId}`, comp);
          }
        }
      }
    } catch (err) {
      console.warn('[application-service] RabbitMQ getCompaniesBatch lỗi:', err.message);
    }

    return results;
  }

  close() {
    for (const [, req] of this.pendingRequests.entries()) {
      clearTimeout(req.timer);
      req.reject(new Error('CompanyClient closed'));
    }
    this.pendingRequests.clear();
  }
}

export default new CompanyClient();
