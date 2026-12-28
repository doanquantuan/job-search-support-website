import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import request from 'supertest';
import {
  TEST_IDS,
  createTestTokens,
  signTestToken,
  getInternalServiceKey,
  createMockApplication,
  createMockHistory,
  createMockJobPost,
} from '../helpers/testUtils.js';

const mockApplicationRepository = {
  findApplicationBySeekerAndJob: jest.fn(),
  createApplication: jest.fn(),
  findApplicationsByJobSeeker: jest.fn(),
  findApplicationById: jest.fn(),
  updateApplicationStatus: jest.fn(),
  withdrawApplication: jest.fn(),
  findApplicationsByJobId: jest.fn(),
  findApplicationsByRecruiter: jest.fn(),
  updateApplicationReminder: jest.fn(),
};

const mockAnalyticsService = {
  getRecruiterAnalytics: jest.fn(),
};

const mockPrisma = {
  jobPost: {
    findUnique: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
};

const mockCompanyClient = {
  getCompanyIdByRecruiter: jest.fn().mockResolvedValue(null),
  getCompaniesBatch: jest.fn().mockResolvedValue([]),
  getCompanyById: jest.fn().mockResolvedValue(null),
};

jest.unstable_mockModule('../../src/repositories/application.repository.js', () => ({
  default: mockApplicationRepository,
}));

jest.unstable_mockModule('../../src/services/analytics.service.js', () => ({
  default: mockAnalyticsService,
}));

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

jest.unstable_mockModule('../../src/rabbitmq/companyClient.js', () => ({
  default: mockCompanyClient,
}));

jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: jest.fn().mockResolvedValue(true),
}));

const { default: app } = await import('../../src/app.js');

const { SEEKER_ID, OTHER_SEEKER_ID, RECRUITER_ID, OTHER_RECRUITER_ID, JOB_ID, APP_ID } = TEST_IDS;
const { seekerToken, recruiterToken, adminToken } = createTestTokens();

describe('Application Service - API Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCompanyClient.getCompaniesBatch.mockResolvedValue([]);
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(null);
  });

  test('API-APP-01: GET /health và GET /api/v1/health trả về 200 healthy cùng traceId; route không tồn tại trả về 404', async () => {
    const rootHealth = await request(app)
      .get('/health')
      .set('x-trace-id', 'trace-api-health-1')
      .set('Origin', 'http://localhost:3000');

    expect(rootHealth.status).toBe(200);
    expect(rootHealth.body.status).toBe('healthy');
    expect(rootHealth.body.service).toBe('application-service');
    expect(rootHealth.headers['x-trace-id']).toBe('trace-api-health-1');
    expect(rootHealth.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const apiHealth = await request(app).get('/api/v1/health');
    expect(apiHealth.status).toBe(200);
    expect(apiHealth.body.service).toBe('application-service');

    const notFound = await request(app).get('/api/v1/khong-ton-tai');
    expect(notFound.status).toBe(404);
    expect(notFound.body.status).toBe('error');
    expect(notFound.body.message).toMatch(/Không tìm thấy tuyến đường/);
  });

  test('API-APP-02: Bảo mật JWT - từ chối thiếu token, token hết hạn, sai chữ ký, sai định dạng (401) và chấp nhận Cookie accessToken', async () => {
    expect((await request(app).get('/api/v1/applications/me')).status).toBe(401);

    const expiredToken = signTestToken(SEEKER_ID, 'JOB_SEEKER', { expiresIn: -10 });
    const wrongSecretToken = signTestToken(SEEKER_ID, 'JOB_SEEKER', {}, 'wrong-secret-key');

    expect(
      (await request(app).get('/api/v1/applications/me').set('Authorization', `Bearer ${expiredToken}`)).status
    ).toBe(401);
    expect(
      (await request(app).get('/api/v1/applications/me').set('Authorization', `Bearer ${wrongSecretToken}`)).status
    ).toBe(401);
    expect(
      (await request(app).get('/api/v1/applications/me').set('Authorization', 'Bearer malformed.jwt')).status
    ).toBe(401);

    mockApplicationRepository.findApplicationsByJobSeeker.mockResolvedValue({
      data: [],
      pagination: { totalItems: 0, page: 1, limit: 10, totalPages: 1 },
    });

    const cookieRes = await request(app)
      .get('/api/v1/applications/me')
      .set('Cookie', `accessToken=${seekerToken}`);
    expect(cookieRes.status).toBe(200);
    expect(cookieRes.body.status).toBe('success');
  });

  test('API-APP-03: GET /api/v1/applications/internal/check/:jobId/:jobSeekerId xác thực khóa nội bộ và kiểm tra UUID', async () => {
    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValue(null);
    const validPath = `/api/v1/applications/internal/check/${JOB_ID}/${SEEKER_ID}`;

    expect((await request(app).get(validPath)).status).toBe(401);
    expect(
      (await request(app).get(validPath).set('x-internal-service-key', 'wrong-key')).status
    ).toBe(401);

    const invalidUuid = await request(app)
      .get(`/api/v1/applications/internal/check/not-a-uuid/${SEEKER_ID}`)
      .set('x-internal-service-key', getInternalServiceKey());
    expect(invalidUuid.status).toBe(400);

    const okRes = await request(app)
      .get(validPath)
      .set('x-internal-service-key', getInternalServiceKey());
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.hasApplied).toBe(false);
  });

  test('API-APP-04: POST /api/v1/applications/apply kiểm tra RBAC (403), thiếu jobId (400), trùng lặp (409) và tạo thành công (201)', async () => {
    const payload = {
      jobId: JOB_ID,
      cvUrl: 'https://r2.example.com/cv.pdf',
      cvTitle: 'Senior Fullstack CV',
      coverLetter: 'Tôi có 5 năm kinh nghiệm...',
    };

    expect(
      (await request(app).post('/api/v1/applications/apply').set('Authorization', `Bearer ${recruiterToken}`).send(payload)).status
    ).toBe(403);
    expect(
      (await request(app).post('/api/v1/applications/apply').set('Authorization', `Bearer ${adminToken}`).send(payload)).status
    ).toBe(403);
    expect(
      (await request(app).post('/api/v1/applications/apply').set('Authorization', `Bearer ${seekerToken}`).send({})).status
    ).toBe(400);

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce({
      applicationId: APP_ID,
      applicationStatus: 'APPLIED',
    });
    const conflict = await request(app)
      .post('/api/v1/applications/apply')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send(payload);
    expect(conflict.status).toBe(409);

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValueOnce(null);
    mockApplicationRepository.createApplication.mockImplementationOnce(async (data) => ({
      applicationId: APP_ID,
      ...data,
      applicationStatus: 'APPLIED',
      appliedAt: new Date().toISOString(),
    }));

    const created = await request(app)
      .post('/api/v1/applications/apply')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send(payload);
    expect(created.status).toBe(201);
    expect(created.body.status).toBe('success');
    expect(created.body.data.applicationId).toBe(APP_ID);
    expect(created.body.data.cvUrl).toBe('https://r2.example.com/cv.pdf');
    expect(created.body.data.cvTitle).toBe('Senior Fullstack CV');
  });

  test('API-APP-05: GET /api/v1/applications/me kiểm tra RBAC (403), validate status (400) và ẩn hoàn toàn ghi chú nội bộ', async () => {
    expect(
      (await request(app).get('/api/v1/applications/me').set('Authorization', `Bearer ${recruiterToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get('/api/v1/applications/me?status=NOT_REAL').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(400);

    const schedule = 'Lịch hẹn phỏng vấn - Thời gian: 10:00';
    const privateNote = 'Private score\nPrivate decision';
    mockApplicationRepository.findApplicationsByJobSeeker.mockResolvedValue({
      data: [
        {
          applicationId: APP_ID,
          statusHistories: [
            { note: schedule, internalNote: privateNote },
            { note: `${schedule}\n[Nội bộ] ${privateNote}` },
          ],
        },
      ],
    });

    const res = await request(app)
      .get('/api/v1/applications/me')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(res.status).toBe(200);
    const [entry] = res.body.data.data;
    expect(entry.lastNote).toBe(schedule);
    expect(entry.statusHistories.map(({ note }) => note)).toEqual([schedule, schedule]);
    expect(JSON.stringify(entry)).not.toMatch(/Private score|Private decision|internalNote/);
  });

  test('API-APP-06: GET /api/v1/applications/check/:jobId kiểm tra RBAC, UUID và trả đúng trạng thái ứng tuyển', async () => {
    expect(
      (await request(app).get(`/api/v1/applications/check/${JOB_ID}`).set('Authorization', `Bearer ${recruiterToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get('/api/v1/applications/check/bad-uuid').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(400);

    mockApplicationRepository.findApplicationBySeekerAndJob.mockResolvedValue({
      applicationId: APP_ID,
      applicationStatus: 'REVIEWING',
      appliedAt: '2026-12-20T09:00:00.000Z',
    });

    const res = await request(app)
      .get(`/api/v1/applications/check/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.hasApplied).toBe(true);
    expect(res.body.data.status).toBe('REVIEWING');
  });

  test('API-APP-07: PATCH /api/v1/applications/:id/withdraw kiểm tra RBAC, UUID và rút đơn không cần body hoặc kèm lý do', async () => {
    expect(
      (await request(app).patch(`/api/v1/applications/${APP_ID}/withdraw`).set('Authorization', `Bearer ${recruiterToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).patch('/api/v1/applications/invalid-id/withdraw').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(400);

    mockApplicationRepository.findApplicationById.mockImplementation(async (id) =>
      createMockApplication({ applicationId: id, jobSeekerId: SEEKER_ID, applicationStatus: 'APPLIED' })
    );
    mockApplicationRepository.withdrawApplication.mockImplementation(async (id, seekerId, note) =>
      createMockApplication({
        applicationId: id,
        jobSeekerId: seekerId,
        applicationStatus: 'WITHDRAWN',
        statusHistories: [
          createMockHistory({ applicationStatus: 'WITHDRAWN', note: note || 'Ứng viên chủ động rút đơn' }),
        ],
      })
    );

    const noBodyRes = await request(app)
      .patch(`/api/v1/applications/${APP_ID}/withdraw`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(noBodyRes.status).toBe(200);
    expect(noBodyRes.body.data.applicationStatus).toBe('WITHDRAWN');

    const withNoteRes = await request(app)
      .patch(`/api/v1/applications/${APP_ID}/withdraw`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ note: 'Đã nhận lời mời khác' });
    expect(withNoteRes.status).toBe(200);
    expect(withNoteRes.body.data.lastNote).toBe('Đã nhận lời mời khác');
  });

  test('API-APP-08: POST /api/v1/applications/:id/remind kiểm tra RBAC, UUID, cooldown 400 và thành công 200', async () => {
    expect(
      (await request(app).post(`/api/v1/applications/${APP_ID}/remind`).set('Authorization', `Bearer ${recruiterToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).post('/api/v1/applications/not-uuid/remind').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(400);

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ lastRemindedAt: new Date(Date.now() - 60 * 60 * 1000) })
    );
    expect(
      (await request(app).post(`/api/v1/applications/${APP_ID}/remind`).set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(400);

    mockApplicationRepository.findApplicationById.mockResolvedValueOnce(
      createMockApplication({ lastRemindedAt: null })
    );
    mockApplicationRepository.updateApplicationReminder.mockImplementationOnce(async (id) =>
      createMockApplication({ applicationId: id, lastRemindedAt: new Date(), reminderCount: 1 })
    );

    const okRes = await request(app)
      .post(`/api/v1/applications/${APP_ID}/remind`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.reminderCount).toBe(1);
  });

  test('API-APP-09: Tuyến Recruiter/Admin (/recruiter/analytics, /recruiter/all, /jobs/:jobId, /:id/status) kiểm tra RBAC & validate', async () => {
    // JOB_SEEKER bị chặn 403 trên tất cả tuyến nhà tuyển dụng
    expect(
      (await request(app).get('/api/v1/applications/recruiter/analytics').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get('/api/v1/applications/recruiter/all').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/v1/applications/jobs/${JOB_ID}`).set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/v1/applications/${APP_ID}/status`)
          .set('Authorization', `Bearer ${seekerToken}`)
          .send({ status: 'VIEWED' })
      ).status
    ).toBe(403);

    // Analytics cho RECRUITER và ADMIN
    mockAnalyticsService.getRecruiterAnalytics.mockImplementation(async (_rid, opts) => ({
      timeRange: opts.timeRange,
      kpis: { applications: 4 },
      funnel: [],
      chart: [],
      jobPerformances: [],
    }));

    const anaRes = await request(app)
      .get(`/api/v1/applications/recruiter/analytics?timeRange=30d&jobId=${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(anaRes.status).toBe(200);
    expect(mockAnalyticsService.getRecruiterAnalytics).toHaveBeenCalledWith(RECRUITER_ID, {
      timeRange: '30d',
      jobId: JOB_ID,
      isAdmin: false,
    });

    const adminAnaRes = await request(app)
      .get('/api/v1/applications/recruiter/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminAnaRes.status).toBe(200);
    expect(mockAnalyticsService.getRecruiterAnalytics).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ isAdmin: true })
    );

    // /recruiter/all & /jobs/:jobId
    expect(
      (await request(app).get('/api/v1/applications/jobs/not-a-uuid').set('Authorization', `Bearer ${recruiterToken}`)).status
    ).toBe(400);
    mockPrisma.jobPost.findUnique.mockResolvedValue(createMockJobPost());
    mockApplicationRepository.findApplicationsByJobId.mockResolvedValue({
      data: [createMockApplication()],
      pagination: { totalItems: 1 },
    });
    mockApplicationRepository.findApplicationsByRecruiter.mockResolvedValue({
      data: [createMockApplication()],
      pagination: { totalItems: 1 },
    });

    const jobListRes = await request(app)
      .get(`/api/v1/applications/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(jobListRes.status).toBe(200);
    expect(jobListRes.body.data.data).toHaveLength(1);

    const allListRes = await request(app)
      .get('/api/v1/applications/recruiter/all')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allListRes.status).toBe(200);
    expect(allListRes.body.data.data).toHaveLength(1);

    // PATCH /:id/status
    expect(
      (
        await request(app)
          .patch('/api/v1/applications/bad-id/status')
          .set('Authorization', `Bearer ${recruiterToken}`)
          .send({ status: 'VIEWED' })
      ).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .patch(`/api/v1/applications/${APP_ID}/status`)
          .set('Authorization', `Bearer ${recruiterToken}`)
          .send({ status: 'INVALID' })
      ).status
    ).toBe(400);

    mockApplicationRepository.findApplicationById.mockImplementationOnce(async (id) =>
      createMockApplication({ applicationId: id, applicationStatus: 'VIEWED' })
    );
    mockApplicationRepository.updateApplicationStatus.mockImplementationOnce(async (id, payload) =>
      createMockApplication({
        applicationId: id,
        applicationStatus: payload.status,
        statusHistories: [
          createMockHistory({
            applicationStatus: payload.status,
            note: payload.note,
            internalNote: payload.internalNote,
          }),
        ],
      })
    );

    const patchRes = await request(app)
      .patch(`/api/v1/applications/${APP_ID}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'INTERVIEW', note: 'Phỏng vấn trực tiếp' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.applicationStatus).toBe('INTERVIEW');
  });

  test('API-APP-10: GET /api/v1/applications/:id xử lý đúng UUID (400), quyền truy cập (403/200) và lỗi Prisma (409/404)', async () => {
    expect(
      (await request(app).get('/api/v1/applications/invalid-uuid').set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(400);

    mockApplicationRepository.findApplicationById.mockResolvedValue(
      createMockApplication({
        jobSeekerId: OTHER_SEEKER_ID,
        jobPost: createMockJobPost({ recruiterId: OTHER_RECRUITER_ID }),
        applicationStatus: 'REVIEWING',
        statusHistories: [createMockHistory({ note: 'Lịch phỏng vấn', internalNote: 'Ghi chú nội bộ' })],
      })
    );

    // Seeker không sở hữu -> 403
    expect(
      (await request(app).get(`/api/v1/applications/${APP_ID}`).set('Authorization', `Bearer ${seekerToken}`)).status
    ).toBe(403);

    // Admin luôn xem được kể cả ghi chú nội bộ
    const adminDetail = await request(app)
      .get(`/api/v1/applications/${APP_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDetail.status).toBe(200);
    expect(adminDetail.body.data.lastNote).toMatch(/\[Nội bộ\] Ghi chú nội bộ/);

    // Prisma known error P2002 được errorHandler map về 409
    mockApplicationRepository.findApplicationById.mockRejectedValueOnce(
      Object.assign(new Error('Unique violation'), {
        name: 'PrismaClientKnownRequestError',
        code: 'P2002',
      })
    );
    const p2002Res = await request(app)
      .get(`/api/v1/applications/${APP_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(p2002Res.status).toBe(409);
  });
});
