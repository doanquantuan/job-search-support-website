import { describe, test, expect, jest, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import {
  TEST_IDS,
  signTestToken,
  createTestTokens,
  mockRedisAndBullMQ,
  createJobPostRepoMock,
  createSavedJobRepoMock,
  createOccupationRepoMock,
  createReportPrismaMock,
  createJobPublisherMock,
} from '../helpers/testMocks.js';

const { USER_ID, RECRUITER_ID, COMPANY_ID, JOB_ID, REPORT_ID, OCC_ID } = TEST_IDS;
const { seekerToken, recruiterToken, adminToken } = createTestTokens();

mockRedisAndBullMQ(jest);

const mockEsClient = {
  search: jest.fn(),
  index: jest.fn().mockResolvedValue({}),
  update: jest.fn().mockResolvedValue({}),
  delete: jest.fn().mockResolvedValue({}),
  bulk: jest.fn().mockResolvedValue({ items: [] }),
  count: jest.fn().mockResolvedValue({ count: 0 }),
  indices: { exists: jest.fn().mockResolvedValue(true), create: jest.fn() },
};

const mockJobPostRepository = createJobPostRepoMock(jest);
const mockSavedJobRepository = createSavedJobRepoMock(jest);
const mockOccupationRepository = createOccupationRepoMock(jest);
const { mockTx, mockPrisma } = createReportPrismaMock(jest);

const mockCompanyBroker = {
  getCompanyIdByUserId: jest.fn(),
  getCompanyById: jest.fn(),
  getCompaniesBatch: jest.fn(),
  getCompanyName: jest.fn(),
};

const mockJobPublisher = createJobPublisherMock(jest);

const mockRateLimiter = {
  checkRateLimit: jest.fn().mockResolvedValue({ allowed: true, count: 1, ttl: 3600 }),
};

jest.unstable_mockModule('../../src/config/elasticsearch.js', () => ({ default: mockEsClient }));
jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: mockPrisma }));
jest.unstable_mockModule('../../src/repositories/jobPost.repository.js', () => ({ default: mockJobPostRepository }));
jest.unstable_mockModule('../../src/repositories/savedJob.repository.js', () => ({ default: mockSavedJobRepository }));
jest.unstable_mockModule('../../src/repositories/occupation.repository.js', () => ({ default: mockOccupationRepository }));
jest.unstable_mockModule('../../src/rabbitmq/companyConsumer.js', () => ({ default: mockCompanyBroker }));
jest.unstable_mockModule('../../src/rabbitmq/jobPublisher.js', () => mockJobPublisher);
jest.unstable_mockModule('../../src/utils/rateLimiter.util.js', () => ({ default: mockRateLimiter }));

const { default: app } = await import('../../src/app.js');

const VALID_JOB_BODY = {
  title: 'Backend Node.js Developer',
  description: 'Phát triển hệ thống microservices với Node.js và PostgreSQL.',
  requirements: 'Ít nhất 2 năm kinh nghiệm Node.js',
  benefits: 'Bảo hiểm đầy đủ, thưởng tháng 13',
  salaryType: 'RANGE',
  salaryMin: 20000000,
  salaryMax: 30000000,
  province: 'Hồ Chí Minh',
  address: 'Quận 1, TP. Hồ Chí Minh',
  workMode: 'HYBRID',
  employmentType: 'FULL_TIME',
  jobLevel: 'MIDDLE',
  educationLevel: 'UNIVERSITY',
};

describe('Job Service - HTTP Layer Integration Tests', () => {
  let consoleErrorSpy;

  beforeAll(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => {
    consoleErrorSpy.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (cb) => cb(mockTx));
    mockRateLimiter.checkRateLimit.mockResolvedValue({ allowed: true, count: 1, ttl: 3600 });
  });

  test('INT-JOB-01: Recruiter tạo, sửa, mở tin; Admin khóa (BANNED) khiến Recruiter không thể tự mở lại và DELETE trả về 404', async () => {
    mockCompanyBroker.getCompanyIdByUserId.mockResolvedValue(COMPANY_ID);
    mockCompanyBroker.getCompanyById.mockResolvedValue({
      companyId: COMPANY_ID,
      companyName: 'Tech Corp',
      logo: 'https://cdn.example.com/logo.png',
    });

    const createdJob = {
      jobId: JOB_ID, userId: RECRUITER_ID, companyId: COMPANY_ID, status: 'DRAFT',
      workingHours: 'Thứ 2 - Thứ 6', ...VALID_JOB_BODY,
    };
    mockJobPostRepository.create.mockResolvedValue(createdJob);

    const createRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send(VALID_JOB_BODY);

    expect(createRes.status).toBe(201);
    expect(mockJobPostRepository.create).toHaveBeenCalledTimes(1);

    mockJobPostRepository.findById.mockResolvedValue(createdJob);
    mockJobPostRepository.update.mockResolvedValue({ ...createdJob, title: 'Senior Node.js Developer' });

    const updateRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ title: 'Senior Node.js Developer' });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.title).toBe('Senior Node.js Developer');
    expect(mockJobPostRepository.update).toHaveBeenCalledTimes(1);

    mockJobPostRepository.updateStatus.mockResolvedValue({ ...createdJob, status: 'PUBLISHED' });

    const statusRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'PUBLISHED' });

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('PUBLISHED');
    expect(mockJobPostRepository.updateStatus).toHaveBeenCalledWith(JOB_ID, 'PUBLISHED');

    const publishedJob = { ...createdJob, status: 'PUBLISHED' };
    mockJobPostRepository.findById.mockResolvedValue(publishedJob);
    mockJobPostRepository.updateStatus.mockResolvedValue({ ...publishedJob, status: 'BANNED' });

    const banRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'BANNED' });

    expect(banRes.status).toBe(200);
    expect(banRes.body.data.status).toBe('BANNED');
    expect(mockJobPostRepository.updateStatus).toHaveBeenCalledWith(JOB_ID, 'BANNED');
    expect(mockEsClient.delete).toHaveBeenCalled();

    mockJobPostRepository.findById.mockResolvedValue({ ...publishedJob, status: 'BANNED' });
    const reopenAttemptRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'PUBLISHED' });

    expect(reopenAttemptRes.status).toBe(403);

    const deleteRes = await request(app)
      .delete(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.status).toBe(404);
  });

  test('INT-JOB-02: GET /api/v1/jobs/search dùng queryParser và trả kết quả từ Elasticsearch không cần RPC công ty', async () => {
    mockEsClient.search.mockResolvedValue({
      hits: {
        total: { value: 1 },
        hits: [
          {
            _id: JOB_ID,
            _score: 8.5,
            _source: {
              jobId: JOB_ID,
              title: 'Senior Backend Developer',
              companyId: COMPANY_ID,
              companyName: 'Tech Corp',
              companyLogo: 'https://cdn.example.com/logo.png',
              salaryType: 'RANGE',
              salaryMin: 25000000,
              salaryMax: 40000000,
              workMode: 'REMOTE',
              province: 'Hà Nội',
              status: 'PUBLISHED',
            },
          },
        ],
      },
    });

    const res = await request(app).get('/api/v1/jobs/search').query({ keyword: 'Senior Backend remote Hà Nội' });

    expect(res.status).toBe(200);
    expect(mockCompanyBroker.getCompaniesBatch).not.toHaveBeenCalled();
    expect(res.body.data.source).toBe('elasticsearch');
    expect(res.body.data.filters).toMatchObject({
      province: 'Hà Nội',
      jobLevel: 'SENIOR',
      workMode: 'REMOTE',
    });
  });

  test('INT-JOB-03: GET /api/v1/jobs/search fallback sang PostgreSQL khi ES lỗi và giữ nguyên filter đã parse', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      mockEsClient.search.mockRejectedValueOnce(new Error('ES unavailable'));
      mockJobPostRepository.findMany.mockResolvedValue({ total: 0, jobs: [] });

      const res = await request(app)
        .get('/api/v1/jobs/search')
        .query({ keyword: 'NodeJS remote Hà Nội', minSalary: 15000000 });

      const dbWhere = mockJobPostRepository.findMany.mock.calls[0][0].where;
      expect(dbWhere.workMode).toBe('REMOTE');
      expect(dbWhere.salaryType).toBe('RANGE');
      expect(res.status).toBe(200);
      expect(res.body.data.source).toBe('postgresql');
    } finally {
      warnSpy.mockRestore();
    }
  });

  test('INT-JOB-04: PATCH /api/v1/jobs/:jobId trả về 403 khi không phải chủ sở hữu hoặc job đang AUTO_HIDDEN', async () => {
    mockJobPostRepository.findById.mockResolvedValueOnce({ jobId: JOB_ID, userId: 'other-user', companyId: 'other-comp', status: 'PUBLISHED' });
    mockCompanyBroker.getCompanyIdByUserId.mockResolvedValue(COMPANY_ID);

    const otherOwnerRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ title: 'New Title' });

    expect(otherOwnerRes.status).toBe(403);

    mockJobPostRepository.findById.mockResolvedValueOnce({ jobId: JOB_ID, userId: RECRUITER_ID, companyId: COMPANY_ID, status: 'AUTO_HIDDEN' });

    const autoHiddenRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ title: 'Attempt Edit Hidden Job' });

    expect(autoHiddenRes.status).toBe(403);
  });

  test('INT-JOB-05: Saved Jobs lưu, kiểm tra, chặn lưu trùng (409) và bỏ lưu tin tuyển dụng', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', deadline: null });
    mockSavedJobRepository.findByUserAndJob
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ userId: USER_ID, jobId: JOB_ID })
      .mockResolvedValueOnce({ userId: USER_ID, jobId: JOB_ID })
      .mockResolvedValueOnce({ userId: USER_ID, jobId: JOB_ID });
    mockSavedJobRepository.create.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });
    mockSavedJobRepository.delete.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });

    const saveRes = await request(app)
      .post(`/api/v1/saved-jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(saveRes.status).toBe(201);

    const checkRes = await request(app)
      .get(`/api/v1/saved-jobs/check/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data).toEqual({ isSaved: true });

    const duplicateRes = await request(app)
      .post(`/api/v1/saved-jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(duplicateRes.status).toBe(409);

    const unsaveRes = await request(app)
      .delete(`/api/v1/saved-jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(unsaveRes.status).toBe(200);
  });

  test('INT-JOB-06: Nhiều người dùng report cùng 1 job cộng dồn riskScore qua mốc FLAGGED_UNDER_REVIEW và tự động AUTO_HIDDEN khi >= 10.0', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const jobState = {
        jobId: JOB_ID,
        title: 'Việc làm nghi vấn lừa đảo',
        status: 'PUBLISHED',
        userId: RECRUITER_ID,
        companyId: COMPANY_ID,
      };
      const summaryState = {
        jobId: JOB_ID,
        totalReports: 0,
        pendingReports: 0,
        riskScore: 0,
        moderationStatus: 'NORMAL',
      };
      const reportedUsers = new Set();

      mockJobPostRepository.findById.mockImplementation(async () => ({ ...jobState }));
      mockPrisma.jobReport.findUnique.mockImplementation(async ({ where }) => {
        const reporter = where.jobId_reportedBy.reportedBy;
        return reportedUsers.has(reporter) ? { reportId: REPORT_ID } : null;
      });
      mockPrisma.jobReport.count.mockResolvedValue(0);

      mockTx.jobReport.create.mockImplementation(async ({ data }) => {
        reportedUsers.add(data.reportedBy);
        return { reportId: `rep-${reportedUsers.size}`, ...data };
      });
      mockTx.jobReportSummary.upsert.mockImplementation(async ({ update }) => {
        summaryState.totalReports += 1;
        summaryState.pendingReports += 1;
        summaryState.riskScore = Math.round((summaryState.riskScore + update.riskScore.increment) * 100) / 100;
        return { ...summaryState };
      });
      mockTx.jobReportSummary.updateMany.mockImplementation(async ({ where, data }) => {
        const allowed = Array.isArray(where.moderationStatus?.in)
          ? where.moderationStatus.in
          : [where.moderationStatus];
        if (allowed.includes(summaryState.moderationStatus)) {
          summaryState.moderationStatus = data.moderationStatus;
          return { count: 1 };
        }
        return { count: 0 };
      });
      mockTx.jobPost.update.mockImplementation(async ({ data }) => {
        jobState.status = data.status;
        return { ...jobState };
      });

      const detailedFraudDesc = 'Tin tuyển dụng yêu cầu ứng viên chuyển khoản đặt cọc trước khi nhận lịch phỏng vấn và có dấu hiệu lừa đảo rõ ràng.';

      for (let i = 1; i <= 6; i += 1) {
        const reporterId = `a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c0${i}`;
        const token = signTestToken(reporterId, 'JOB_SEEKER');

        const res = await request(app)
          .post('/api/v1/job-reports')
          .set('Authorization', `Bearer ${token}`)
          .send({ jobId: JOB_ID, reason: 'FRAUD', description: detailedFraudDesc });

        expect(res.status).toBe(201);

        if (i === 1) {
          expect(summaryState.moderationStatus).toBe('NORMAL');
          expect(jobState.status).toBe('PUBLISHED');
          expect(mockJobPublisher.publishJobStatusChanged).not.toHaveBeenCalled();
        }
        if (i === 3) {
          expect(summaryState.moderationStatus).toBe('FLAGGED_UNDER_REVIEW');
          expect(jobState.status).toBe('PUBLISHED');
          expect(mockJobPublisher.publishJobStatusChanged).not.toHaveBeenCalled();
        }
      }

      expect(summaryState.riskScore).toBeGreaterThanOrEqual(10.0);
      expect(summaryState.moderationStatus).toBe('AUTO_HIDDEN');
      expect(jobState.status).toBe('AUTO_HIDDEN');
      expect(mockJobPublisher.publishJobStatusChanged).toHaveBeenCalledWith(JOB_ID, 'AUTO_HIDDEN');
      expect(mockEsClient.delete).toHaveBeenCalled();
      expect(mockJobPublisher.publishJobReportAlert).toHaveBeenCalledTimes(1);
      expect(mockJobPublisher.publishJobAutoHidden).toHaveBeenCalledTimes(1);

      const blockedAfterHidden = await request(app)
        .post('/api/v1/job-reports')
        .set('Authorization', `Bearer ${signTestToken('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c99', 'JOB_SEEKER')}`)
        .send({ jobId: JOB_ID, reason: 'FRAUD', description: detailedFraudDesc });

      expect(blockedAfterHidden.status).toBe(400);
    } finally {
      warnSpy.mockRestore();
    }
  });

  test('INT-JOB-07: Admin xử lý report RESOLVED khóa job (BANNED) và REJECTED không khóa job', async () => {
    mockPrisma.jobReport.findUnique.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
    mockTx.jobReport.update.mockResolvedValueOnce({ reportId: REPORT_ID, status: 'REJECTED' });

    const rejectRes = await request(app)
      .patch(`/api/v1/job-reports/${REPORT_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED', adminNote: 'Không đủ bằng chứng' });

    expect(rejectRes.status).toBe(200);
    expect(mockTx.jobPost.update).not.toHaveBeenCalled();

    mockTx.jobReport.update.mockResolvedValueOnce({ reportId: REPORT_ID, status: 'RESOLVED' });
    mockTx.jobPost.update.mockResolvedValueOnce({ jobId: JOB_ID, status: 'BANNED' });
    mockTx.jobReportSummary.updateMany.mockResolvedValueOnce({ count: 1 });

    const resolveRes = await request(app)
      .patch(`/api/v1/job-reports/${REPORT_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED', adminNote: 'Xác nhận vi phạm' });

    expect(resolveRes.status).toBe(200);
    expect(mockTx.jobPost.update).toHaveBeenCalledWith({
      where: { jobId: JOB_ID },
      data: { status: 'BANNED' },
    });
    expect(mockTx.jobReportSummary.updateMany).toHaveBeenCalledWith({
      where: { jobId: JOB_ID },
      data: { moderationStatus: 'BANNED' },
    });
    expect(mockJobPublisher.publishJobStatusChanged).toHaveBeenCalledWith(JOB_ID, 'BANNED');
    expect(mockEsClient.delete).toHaveBeenCalled();
  });

  test('INT-JOB-08: Admin tạo ngành nghề và public lấy danh sách ngành nghề', async () => {
    mockOccupationRepository.findByName.mockResolvedValue(null);
    mockOccupationRepository.create.mockResolvedValue({ occupationId: OCC_ID, occupationName: 'Công nghệ thông tin' });
    mockOccupationRepository.findAll.mockResolvedValue([{ occupationId: OCC_ID, occupationName: 'Công nghệ thông tin' }]);

    const createRes = await request(app)
      .post('/api/v1/occupations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ occupationName: 'Công nghệ thông tin' });
    expect(createRes.status).toBe(201);

    const listRes = await request(app).get('/api/v1/occupations');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
  });
});
