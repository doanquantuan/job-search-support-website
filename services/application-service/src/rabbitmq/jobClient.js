import prisma from '../config/prisma.js';
import { RequestReplyClient } from './request-reply.client.js';

class JobClient extends RequestReplyClient {
  constructor() {
    super({
      exchange: 'job_exchange',
      responseQueue: 'application_service_job_response_queue',
      replyTo: 'application.job.response',
      serviceName: 'job-service',
    });
  }

  /**
   * Lấy thông tin tin tuyển dụng: ưu tiên local CQRS DB trước, nếu chưa có thì hỏi job-service qua RabbitMQ
   */
  async getJobById(jobId) {
    if (!jobId) return null;

    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(jobId);

    // 1. Kiểm tra local DB (JobPost replica)
    if (isUuid) {
      try {
        const localJob = await prisma.jobPost.findUnique({ where: { jobId } });
        if (localJob) return localJob;
      } catch (_err) {}
    }

    // 2. Gửi request qua RabbitMQ nếu local DB chưa có
    try {
      const jobData = await this.sendRequest('job.get_by_id', { jobId });
      if (jobData && jobData.jobId && isUuid) {
        // Lưu/cập nhật vào local replica
        return await prisma.jobPost.upsert({
          where: { jobId: jobData.jobId },
          update: {
            title: jobData.title || 'Tin tuyển dụng',
            recruiterId: jobData.userId || jobData.recruiterId || null,
            companyId: jobData.companyId || null,
            status: jobData.status || 'OPEN',
          },
          create: {
            jobId: jobData.jobId,
            title: jobData.title || 'Tin tuyển dụng',
            recruiterId: jobData.userId || jobData.recruiterId || null,
            companyId: jobData.companyId || null,
            status: jobData.status || 'OPEN',
          },
        });
      }
    } catch (err) {
      console.warn(`[application-service] RabbitMQ getJobById (${jobId}) lỗi:`, err.message);
    }

    return null;
  }

  /**
   * Lấy dữ liệu phân tích lượt xem (job views) qua RabbitMQ
   */
  async getJobViewsAnalytics(userId, timeRange = '7d') {
    try {
      const res = await this.sendRequest('job.get_views_analytics', { userId, timeRange });
      if (res) return res;
    } catch (err) {
      console.warn('[application-service] RabbitMQ getJobViewsAnalytics lỗi:', err.message);
    }

    return {
      totalCurrentViews: 0,
      totalPrevViews: 0,
      viewsGrowth: '+0%',
      chartViews: [],
      viewsPerJob: {},
      jobMetaPerJob: {},
    };
  }

  close() {
    for (const [, req] of this.pendingRequests.entries()) {
      clearTimeout(req.timer);
      req.reject(new Error('JobClient closed'));
    }
    this.pendingRequests.clear();
  }
}

export default new JobClient();
