import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import request from 'supertest';
import { createInMemoryPrismaStore } from '../helpers/inMemoryPrisma.js';
import {
  TEST_IDS,
  createTestTokens,
  getInternalServiceKey,
} from '../helpers/testUtils.js';

const {
  SEEKER_ID,
  RECRUITER_ID,
  OTHER_RECRUITER_ID,
  COMPANY_ID,
  OTHER_COMPANY_ID,
  JOB_ID,
  JOB_ID_2,
  CV_ID,
} = TEST_IDS;

const {
  seekerToken,
  otherSeekerToken,
  recruiterToken,
  otherRecruiterToken,
  adminToken,
} = createTestTokens();

const store = createInMemoryPrismaStore();

const mockCompanyClient = {
  getCompaniesBatch: jest.fn(),
  getCompanyIdByRecruiter: jest.fn(),
  getCompanyById: jest.fn(),
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: store.prismaMock,
}));

jest.unstable_mockModule('../../src/rabbitmq/companyClient.js', () => ({
  default: mockCompanyClient,
}));

jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: jest.fn().mockResolvedValue(true),
}));

const { default: app } = await import('../../src/app.js');
const { handleJobSyncEvent } = await import('../../src/rabbitmq/jobConsumer.js');

const authHeader = (token) => ({ Authorization: `Bearer ${token}` });

describe('Application Service - Flow Integration Tests', () => {
  beforeEach(() => {
    store.reset();
    jest.clearAllMocks();
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(null);
    mockCompanyClient.getCompaniesBatch.mockImplementation(async (ids) =>
      ids.map((id) => ({
        companyId: id,
        companyName: id === COMPANY_ID ? 'TechNova Solutions' : 'FinTech Nova',
        logo: `https://cdn.example.com/${id}.png`,
      }))
    );
  });

  test('INT-APP-01: Toàn bộ vòng đời ứng tuyển từ đồng bộ job -> nộp đơn -> NTD tự động xem -> phỏng vấn (ẩn ghi chú nội bộ) -> trúng tuyển', async () => {
    // 1. Đồng bộ tin tuyển dụng qua RabbitMQ consumer
    await handleJobSyncEvent(
      {
        data: {
          jobId: JOB_ID,
          title: 'Senior Backend Node.js Developer',
          userId: RECRUITER_ID,
          companyId: COMPANY_ID,
          status: 'PUBLISHED',
        },
      },
      { fields: { routingKey: 'job.created' } }
    );

    // 2. Ứng viên nộp hồ sơ kèm CV snapshot & thư giới thiệu
    const applyRes = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({
        jobId: JOB_ID,
        cvId: CV_ID,
        cvUrl: 'https://r2.example.com/cv-quan.pdf',
        cvTitle: 'CV Backend Senior 2026',
        coverLetter: '  Tôi có 5 năm kinh nghiệm Node.js và PostgreSQL.  ',
      });
    expect(applyRes.status).toBe(201);
    const appId = applyRes.body.data.applicationId;
    expect(applyRes.body.data.applicationStatus).toBe('APPLIED');
    expect(applyRes.body.data.coverLetter).toBe('Tôi có 5 năm kinh nghiệm Node.js và PostgreSQL.');
    expect(store.statusHistories).toHaveLength(1);

    // 3. Kiểm tra trạng thái ứng tuyển (cả phía ứng viên lẫn tuyến internal service)
    const seekerCheck = await request(app)
      .get(`/api/v1/applications/check/${JOB_ID}`)
      .set(authHeader(seekerToken));
    expect(seekerCheck.status).toBe(200);
    expect(seekerCheck.body.data.hasApplied).toBe(true);
    expect(seekerCheck.body.data.status).toBe('APPLIED');

    const internalCheck = await request(app)
      .get(`/api/v1/applications/internal/check/${JOB_ID}/${SEEKER_ID}`)
      .set('x-internal-service-key', getInternalServiceKey());
    expect(internalCheck.status).toBe(200);
    expect(internalCheck.body.data.hasApplied).toBe(true);
    expect(internalCheck.body.data.applicationId).toBe(appId);

    // 4. Nhà tuyển dụng mở chi tiết đơn lần đầu -> tự động chuyển APPLIED -> VIEWED
    const autoViewRes = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set(authHeader(recruiterToken));
    expect(autoViewRes.status).toBe(200);
    expect(autoViewRes.body.data.applicationStatus).toBe('VIEWED');
    expect(autoViewRes.body.data.statusHistories).toHaveLength(2);

    // 5. Nhà tuyển dụng chuyển sang REVIEWING (chặn ứng viên rút đơn từ đây) rồi INTERVIEW kèm lịch phỏng vấn & ghi chú nội bộ
    const reviewingRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'REVIEWING', note: 'CV khớp 95% yêu cầu' });
    expect(reviewingRes.status).toBe(200);
    expect(reviewingRes.body.data.applicationStatus).toBe('REVIEWING');

    const blockedWithdrawAtReviewing = await request(app)
      .patch(`/api/v1/applications/${appId}/withdraw`)
      .set(authHeader(seekerToken));
    expect(blockedWithdrawAtReviewing.status).toBe(400);

    const interviewRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({
        status: 'INTERVIEW',
        note: 'Đề xuất trần lương 42 triệu\nCần kiểm tra system design',
        interviewDetails: {
          date: '2026-12-30T09:00:00.000Z',
          location: 'Google Meet',
          interviewer: 'Engineering Manager',
        },
      });
    expect(interviewRes.status).toBe(200);
    expect(interviewRes.body.data.applicationStatus).toBe('INTERVIEW');
    expect(interviewRes.body.data.lastNote).toMatch(/Lịch hẹn phỏng vấn/);
    expect(interviewRes.body.data.lastNote).toMatch(/\[Nội bộ\] Đề xuất trần lương 42 triệu/);

    // 6. Ứng viên xem /me và /:id -> thấy lịch phỏng vấn, TUYỆT ĐỐI KHÔNG rò rỉ ghi chú nội bộ
    const myAppsRes = await request(app)
      .get('/api/v1/applications/me')
      .set(authHeader(seekerToken));
    expect(myAppsRes.status).toBe(200);
    const myEntry = myAppsRes.body.data.data[0];
    expect(myEntry.applicationStatus).toBe('INTERVIEW');
    expect(myEntry.lastNote).toMatch(/Lịch hẹn phỏng vấn.*Google Meet.*Engineering Manager/);
    expect(JSON.stringify(myEntry)).not.toMatch(/Đề xuất trần lương|system design|CV khớp 95%|\[Nội bộ\]/);

    const seekerDetailRes = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set(authHeader(seekerToken));
    expect(seekerDetailRes.status).toBe(200);
    expect(JSON.stringify(seekerDetailRes.body.data)).not.toMatch(/Đề xuất trần lương|CV khớp 95%|\[Nội bộ\]/);

    // 7. Nhà tuyển dụng chốt HIRED -> chặn ứng viên rút đơn hoặc nhắc NTD (400)
    const hiredRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'HIRED', note: 'Ứng viên đồng ý offer' });
    expect(hiredRes.status).toBe(200);
    expect(hiredRes.body.data.applicationStatus).toBe('HIRED');

    const blockedWithdraw = await request(app)
      .patch(`/api/v1/applications/${appId}/withdraw`)
      .set(authHeader(seekerToken));
    expect(blockedWithdraw.status).toBe(400);

    const blockedRemind = await request(app)
      .post(`/api/v1/applications/${appId}/remind`)
      .set(authHeader(seekerToken));
    expect(blockedRemind.status).toBe(400);
  });

  test('INT-APP-02: Luồng rút đơn ngăn rút lần 2 (400), ngăn NTD đổi trạng thái (400), và cho phép ứng viên nộp lại hồ sơ', async () => {
    const applyRes = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID, jobTitle: 'DevOps Engineer', recruiterId: RECRUITER_ID, companyId: COMPANY_ID });
    expect(applyRes.status).toBe(201);
    const appId = applyRes.body.data.applicationId;

    const withdrawRes = await request(app)
      .patch(`/api/v1/applications/${appId}/withdraw`)
      .set(authHeader(seekerToken))
      .send({ note: 'Thay đổi kế hoạch cá nhân' });
    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.data.applicationStatus).toBe('WITHDRAWN');
    expect(withdrawRes.body.data.lastNote).toBe('Thay đổi kế hoạch cá nhân');

    // checkAppliedStatus trả về hasApplied=false nhưng vẫn ghi nhận status=WITHDRAWN
    const checkRes = await request(app)
      .get(`/api/v1/applications/check/${JOB_ID}`)
      .set(authHeader(seekerToken));
    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.hasApplied).toBe(false);
    expect(checkRes.body.data.status).toBe('WITHDRAWN');

    // Rút lại lần 2 -> 400
    const withdrawAgainRes = await request(app)
      .patch(`/api/v1/applications/${appId}/withdraw`)
      .set(authHeader(seekerToken));
    expect(withdrawAgainRes.status).toBe(400);

    // NTD cố gắng cập nhật trạng thái đơn đã rút -> 400
    const updateWithdrawnRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'INTERVIEW' });
    expect(updateWithdrawnRes.status).toBe(400);
    expect(updateWithdrawnRes.body.message).toMatch(/Ứng viên đã rút đơn/);

    // Ứng viên nộp lại vào cùng công việc -> 201, mở lại đơn về APPLIED và giữ lịch sử đầy đủ
    const reapplyRes = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({
        jobId: JOB_ID,
        cvUrl: 'https://r2.example.com/cv-updated.pdf',
        cvTitle: 'CV Updated',
        coverLetter: 'Ứng tuyển lại với CV mới',
      });
    expect(reapplyRes.status).toBe(201);
    expect(reapplyRes.body.data.applicationId).toBe(appId);
    expect(reapplyRes.body.data.applicationStatus).toBe('APPLIED');
    expect(reapplyRes.body.data.cvTitle).toBe('CV Updated');
    expect(store.applications.size).toBe(1);
    expect(store.statusHistories).toHaveLength(3);

    const checkAfterReapply = await request(app)
      .get(`/api/v1/applications/check/${JOB_ID}`)
      .set(authHeader(seekerToken));
    expect(checkAfterReapply.body.data.hasApplied).toBe(true);
    expect(checkAfterReapply.body.data.status).toBe('APPLIED');
  });

  test('INT-APP-03: Luồng nhắc nhở NTD thực thi cooldown 24 giờ, tăng reminderCount và chặn người dùng khác', async () => {
    const applyRes = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID, jobTitle: 'QA Automation', recruiterId: RECRUITER_ID, companyId: COMPANY_ID });
    const appId = applyRes.body.data.applicationId;

    // Nhắc lần 1 -> 200, reminderCount=1
    const remind1 = await request(app)
      .post(`/api/v1/applications/${appId}/remind`)
      .set(authHeader(seekerToken));
    expect(remind1.status).toBe(200);
    expect(remind1.body.data.reminderCount).toBe(1);

    // Nhắc ngay lập tức lần 2 -> 400 cooldown
    const remind2 = await request(app)
      .post(`/api/v1/applications/${appId}/remind`)
      .set(authHeader(seekerToken));
    expect(remind2.status).toBe(400);
    expect(remind2.body.message).toMatch(/Bạn đã gửi lời nhắc gần đây/);

    // Ứng viên khác cố gửi nhắc -> 403
    const foreignRemind = await request(app)
      .post(`/api/v1/applications/${appId}/remind`)
      .set(authHeader(otherSeekerToken));
    expect(foreignRemind.status).toBe(403);

    // Giả lập đã qua 25 tiếng -> nhắc thành công, reminderCount=2
    const savedApp = store.applications.get(appId);
    savedApp.lastRemindedAt = new Date(Date.now() - 25 * 60 * 60 * 1000);

    const remind3 = await request(app)
      .post(`/api/v1/applications/${appId}/remind`)
      .set(authHeader(seekerToken));
    expect(remind3.status).toBe(200);
    expect(remind3.body.data.reminderCount).toBe(2);
  });

  test('INT-APP-04: Cô lập phân quyền đa công ty (Multi-Tenant Isolation) giữa 2 ứng viên, 2 nhà tuyển dụng và Admin', async () => {
    const app1Res = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID, jobTitle: 'Job Company A', recruiterId: RECRUITER_ID, companyId: COMPANY_ID });
    const app2Res = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(otherSeekerToken))
      .send({ jobId: JOB_ID_2, jobTitle: 'Job Company B', recruiterId: OTHER_RECRUITER_ID, companyId: OTHER_COMPANY_ID });
    const app1Id = app1Res.body.data.applicationId;
    const app2Id = app2Res.body.data.applicationId;

    // Seeker 1 không thể xem hoặc rút đơn của Seeker 2
    expect((await request(app).get(`/api/v1/applications/${app2Id}`).set(authHeader(seekerToken))).status).toBe(403);
    expect((await request(app).patch(`/api/v1/applications/${app2Id}/withdraw`).set(authHeader(seekerToken))).status).toBe(403);

    // Recruiter B không thể xem danh sách, chi tiết hoặc đổi trạng thái đơn thuộc Job 1 của Recruiter A
    expect((await request(app).get(`/api/v1/applications/jobs/${JOB_ID}`).set(authHeader(otherRecruiterToken))).status).toBe(403);
    expect((await request(app).get(`/api/v1/applications/${app1Id}`).set(authHeader(otherRecruiterToken))).status).toBe(403);
    expect(
      (
        await request(app)
          .patch(`/api/v1/applications/${app1Id}/status`)
          .set(authHeader(otherRecruiterToken))
          .send({ status: 'REJECTED' })
      ).status
    ).toBe(403);

    // /recruiter/all chỉ trả hồ sơ thuộc công ty của Recruiter tương ứng
    const recAList = await request(app).get('/api/v1/applications/recruiter/all').set(authHeader(recruiterToken));
    expect(recAList.status).toBe(200);
    expect(recAList.body.data.data.map((a) => a.applicationId)).toEqual([app1Id]);

    const recBList = await request(app).get('/api/v1/applications/recruiter/all').set(authHeader(otherRecruiterToken));
    expect(recBList.status).toBe(200);
    expect(recBList.body.data.data.map((a) => a.applicationId)).toEqual([app2Id]);

    // Admin thấy tất cả hồ sơ từ mọi công ty
    const adminList = await request(app).get('/api/v1/applications/recruiter/all').set(authHeader(adminToken));
    expect(adminList.status).toBe(200);
    expect(adminList.body.data.data).toHaveLength(2);
  });

  test('INT-APP-05: Phân trang, lọc theo trạng thái và lọc theo jobId trên các danh sách /me, /jobs/:jobId, /recruiter/all', async () => {
    const a1 = (
      await request(app)
        .post('/api/v1/applications/apply')
        .set(authHeader(seekerToken))
        .send({ jobId: JOB_ID, jobTitle: 'Backend #1', recruiterId: RECRUITER_ID, companyId: COMPANY_ID })
    ).body.data.applicationId;

    const a2 = (
      await request(app)
        .post('/api/v1/applications/apply')
        .set(authHeader(seekerToken))
        .send({ jobId: JOB_ID_2, jobTitle: 'Frontend #2', recruiterId: RECRUITER_ID, companyId: COMPANY_ID })
    ).body.data.applicationId;

    await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(otherSeekerToken))
      .send({ jobId: JOB_ID, jobTitle: 'Backend #1', recruiterId: RECRUITER_ID, companyId: COMPANY_ID });

    // Đổi a2 sang INTERVIEW
    await request(app)
      .patch(`/api/v1/applications/${a2}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'INTERVIEW' });

    // Ứng viên phân trang page=1, limit=1 trên /me
    const page1 = await request(app)
      .get('/api/v1/applications/me?page=1&limit=1')
      .set(authHeader(seekerToken));
    expect(page1.status).toBe(200);
    expect(page1.body.data.data).toHaveLength(1);
    expect(page1.body.data.pagination.totalItems).toBe(2);
    expect(page1.body.data.pagination.totalPages).toBe(2);
    expect(page1.body.data.pagination.hasNextPage).toBe(true);

    // Ứng viên lọc theo status=interview (không phân biệt hoa thường)
    const onlyInterview = await request(app)
      .get('/api/v1/applications/me?status=interview')
      .set(authHeader(seekerToken));
    expect(onlyInterview.status).toBe(200);
    expect(onlyInterview.body.data.data.map((x) => x.applicationId)).toEqual([a2]);

    // Recruiter lọc theo jobId và status trên /recruiter/all và /jobs/:jobId
    const recByJob = await request(app)
      .get(`/api/v1/applications/recruiter/all?jobId=${JOB_ID}&status=APPLIED`)
      .set(authHeader(recruiterToken));
    expect(recByJob.status).toBe(200);
    expect(recByJob.body.data.data).toHaveLength(2);
    expect(recByJob.body.data.data.some((x) => x.applicationId === a1)).toBe(true);

    const jobApplicants = await request(app)
      .get(`/api/v1/applications/jobs/${JOB_ID_2}?status=INTERVIEW`)
      .set(authHeader(recruiterToken));
    expect(jobApplicants.status).toBe(200);
    expect(jobApplicants.body.data.data.map((x) => x.applicationId)).toEqual([a2]);
  });

  test('INT-APP-06: GET /api/v1/applications/recruiter/analytics tổng hợp KPI, biểu đồ, phễu ATS và hiệu quả từng tin theo dữ liệu thực trong store', async () => {
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(COMPANY_ID);

    // Tạo 2 tin tuyển dụng của Recruiter
    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, title: 'Senior Node.js', userId: RECRUITER_ID, companyId: COMPANY_ID, status: 'PUBLISHED' } },
      { fields: { routingKey: 'job.created' } }
    );
    await handleJobSyncEvent(
      { data: { jobId: JOB_ID_2, title: 'DevOps Lead', userId: RECRUITER_ID, companyId: COMPANY_ID, status: 'PUBLISHED' } },
      { fields: { routingKey: 'job.created' } }
    );

    // Ứng viên 1 nộp vào JOB_ID -> chuyển thành INTERVIEW
    const a1 = (
      await request(app)
        .post('/api/v1/applications/apply')
        .set(authHeader(seekerToken))
        .send({ jobId: JOB_ID })
    ).body.data.applicationId;
    await request(app)
      .patch(`/api/v1/applications/${a1}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'INTERVIEW' });

    // Ứng viên 2 nộp vào JOB_ID -> chuyển thành HIRED
    const a2 = (
      await request(app)
        .post('/api/v1/applications/apply')
        .set(authHeader(otherSeekerToken))
        .send({ jobId: JOB_ID })
    ).body.data.applicationId;
    await request(app)
      .patch(`/api/v1/applications/${a2}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'HIRED' });

    // Thêm 1 đơn thuộc kỳ trước (10 ngày trước) để kiểm tra tăng trưởng so với kỳ trước (7d)
    const prevAppId = (
      await request(app)
        .post('/api/v1/applications/apply')
        .set(authHeader(seekerToken))
        .send({ jobId: JOB_ID_2 })
    ).body.data.applicationId;
    store.applications.get(prevAppId).appliedAt = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

    // Gọi analytics 7d
    const res7d = await request(app)
      .get('/api/v1/applications/recruiter/analytics?timeRange=7d')
      .set(authHeader(recruiterToken));
    expect(res7d.status).toBe(200);
    const d7 = res7d.body.data;
    expect(d7.kpis.applications).toBe(2);
    expect(d7.kpis.applicationsGrowth).toBe('+100%'); // current=2 vs prev=1 => +100%
    expect(d7.kpis.hired).toBe(1);
    expect(d7.chart).toHaveLength(7);
    expect(d7.chart.reduce((s, b) => s + b.apps, 0)).toBe(2);

    const funnelMap = Object.fromEntries(d7.funnel.map((f) => [f.stage, f.count]));
    expect(funnelMap.APPLIED).toBe(1);
    expect(funnelMap.INTERVIEW).toBe(1);
    expect(funnelMap.HIRED).toBe(1);
    expect(d7.insight).toMatch(/cao hơn so với mặt bằng chung/); // 1/3 = 33% >= 30%

    const perfById = Object.fromEntries(d7.jobPerformances.map((j) => [j.id, j]));
    expect(perfById[JOB_ID].apps).toBe(2);
    expect(perfById[JOB_ID_2].apps).toBe(1);

    // Lọc theo từng jobId cụ thể và kiểm tra các timeRange còn lại (30d, quarter, year)
    const filteredJob = await request(app)
      .get(`/api/v1/applications/recruiter/analytics?timeRange=30d&jobId=${JOB_ID}`)
      .set(authHeader(recruiterToken));
    expect(filteredJob.status).toBe(200);
    expect(filteredJob.body.data.jobPerformances).toHaveLength(1);
    expect(filteredJob.body.data.chart).toHaveLength(4);

    const yearRes = await request(app)
      .get('/api/v1/applications/recruiter/analytics?timeRange=year')
      .set(authHeader(adminToken));
    expect(yearRes.status).toBe(200);
    expect(yearRes.body.data.chart).toHaveLength(4);
  });

  test('INT-APP-07: CQRS jobConsumer cập nhật tiêu đề và trạng thái tin đồng bộ vào danh sách ứng tuyển và analytics', async () => {
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(COMPANY_ID);

    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, title: 'Junior Node.js', userId: RECRUITER_ID, companyId: COMPANY_ID, status: 'PUBLISHED' } },
      { fields: { routingKey: 'job.created' } }
    );

    await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID });

    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, title: 'Senior Node.js (Updated)' } },
      { fields: { routingKey: 'job.updated' } }
    );

    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, status: 'CLOSED' } },
      {
        fields: { routingKey: 'application_job_sync_queue' },
        properties: { headers: { 'x-original-routing-key': 'job.status_changed' } },
      }
    );

    const myApps = await request(app).get('/api/v1/applications/me').set(authHeader(seekerToken));
    expect(myApps.status).toBe(200);
    expect(myApps.body.data.data[0].jobTitle).toBe('Senior Node.js (Updated)');

    const analytics = await request(app)
      .get('/api/v1/applications/recruiter/analytics?timeRange=7d')
      .set(authHeader(recruiterToken));
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.jobPerformances[0].title).toBe('Senior Node.js (Updated)');
    expect(analytics.body.data.jobPerformances[0].status).toBe('CLOSED');
  });

  test('INT-APP-08: Chặn nộp trùng lặp (409) và luồng từ chối REJECTED khóa rút đơn/nhắc NTD nhưng giữ hasApplied=true', async () => {
    const first = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID, jobTitle: 'Security Engineer', recruiterId: RECRUITER_ID, companyId: COMPANY_ID });
    expect(first.status).toBe(201);
    const appId = first.body.data.applicationId;

    const duplicate = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID });
    expect(duplicate.status).toBe(409);
    expect(store.applications.size).toBe(1);

    const rejectRes = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'REJECTED', note: 'Chưa đủ kinh nghiệm thực tế' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.applicationStatus).toBe('REJECTED');

    const checkRes = await request(app)
      .get(`/api/v1/applications/check/${JOB_ID}`)
      .set(authHeader(seekerToken));
    expect(checkRes.body.data.hasApplied).toBe(true);
    expect(checkRes.body.data.status).toBe('REJECTED');

    expect(
      (await request(app).patch(`/api/v1/applications/${appId}/withdraw`).set(authHeader(seekerToken))).status
    ).toBe(400);
    expect(
      (await request(app).post(`/api/v1/applications/${appId}/remind`).set(authHeader(seekerToken))).status
    ).toBe(400);
  });

  test('INT-APP-09: Khi tin đồng bộ sang BANNED, Recruiter chỉ xem read-only (không tự VIEWED) và bị chặn 403 khi đổi trạng thái hồ sơ', async () => {
    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, title: 'Backend Engineer', userId: RECRUITER_ID, companyId: COMPANY_ID, status: 'PUBLISHED' } },
      { fields: { routingKey: 'job.created' } }
    );

    const applyRes = await request(app)
      .post('/api/v1/applications/apply')
      .set(authHeader(seekerToken))
      .send({ jobId: JOB_ID });
    expect(applyRes.status).toBe(201);
    const appId = applyRes.body.data.applicationId;

    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, status: 'BANNED' } },
      {
        fields: { routingKey: 'application_job_sync_queue' },
        properties: { headers: { 'x-original-routing-key': 'job.status_changed' } },
      }
    );

    const readOnlyDetail = await request(app)
      .get(`/api/v1/applications/${appId}`)
      .set(authHeader(recruiterToken));
    expect(readOnlyDetail.status).toBe(200);
    expect(readOnlyDetail.body.data.applicationStatus).toBe('APPLIED');
    expect(readOnlyDetail.body.data.jobStatus).toBe('BANNED');

    const blockedUpdate = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'INTERVIEW', note: 'Mời phỏng vấn' });
    expect(blockedUpdate.status).toBe(403);

    await handleJobSyncEvent(
      { data: { jobId: JOB_ID, status: 'PUBLISHED' } },
      {
        fields: { routingKey: 'application_job_sync_queue' },
        properties: { headers: { 'x-original-routing-key': 'job.status_changed' } },
      }
    );

    const allowedUpdate = await request(app)
      .patch(`/api/v1/applications/${appId}/status`)
      .set(authHeader(recruiterToken))
      .send({ status: 'INTERVIEW', note: 'Mời phỏng vấn sau khi mở lại tin' });
    expect(allowedUpdate.status).toBe(200);
    expect(allowedUpdate.body.data.applicationStatus).toBe('INTERVIEW');
  });
});
