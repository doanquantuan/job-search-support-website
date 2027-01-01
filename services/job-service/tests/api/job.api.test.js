import { describe, test, expect, jest, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import {
  TEST_IDS,
  signTestToken,
  createTestTokens,
  mockRedisAndBullMQ,
  createSavedJobServiceMock,
  createJobReportServiceMock,
} from '../helpers/testMocks.js';

const { USER_ID, RECRUITER_ID, JOB_ID, REPORT_ID } = TEST_IDS;
const { seekerToken, recruiterToken, adminToken } = createTestTokens();

mockRedisAndBullMQ(jest);

const mockJobPostService = {
  getJobPosts: jest.fn(),
  searchJobs: jest.fn(),
  autocompleteJobs: jest.fn(),
  getMyJobs: jest.fn(),
  getRecruiterJobMetrics: jest.fn(),
  getJobPostById: jest.fn(),
  createJobPost: jest.fn(),
  updateJobPost: jest.fn(),
  updateJobPostStatus: jest.fn(),
  getRecommendationJobs: jest.fn(),
  getCompanyJobCountsInternal: jest.fn(),
  getSingleCompanyJobCountInternal: jest.fn(),
};

const mockSavedJobService = createSavedJobServiceMock(jest);
const mockJobReportService = createJobReportServiceMock(jest);

const mockOccupationService = {
  getAllOccupations: jest.fn(),
  getOccupationById: jest.fn(),
  createOccupation: jest.fn(),
  updateOccupation: jest.fn(),
  deleteOccupation: jest.fn(),
};

jest.unstable_mockModule('../../src/services/jobPost.service.js', () => ({ default: mockJobPostService }));
jest.unstable_mockModule('../../src/services/savedJob.service.js', () => ({ default: mockSavedJobService }));
jest.unstable_mockModule('../../src/services/jobReport.service.js', () => ({ default: mockJobReportService }));
jest.unstable_mockModule('../../src/services/occupation.service.js', () => ({ default: mockOccupationService }));

const { default: app } = await import('../../src/app.js');

describe('Job Service - API Tests', () => {
  let consoleErrorSpy;

  beforeAll(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => {
    consoleErrorSpy.mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('API-JOB-01: GET /health trả về 200 healthy', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'healthy' });
  });

  test('API-JOB-02: GET /api/v1/jobs/search trả về 200 với kết quả tìm kiếm', async () => {
    mockJobPostService.searchJobs.mockResolvedValue({
      jobs: [{ jobId: JOB_ID, title: 'Backend Developer' }],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
      source: 'elasticsearch',
    });

    const res = await request(app).get('/api/v1/jobs/search?keyword=backend');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(mockJobPostService.searchJobs).toHaveBeenCalledTimes(1);
  });

  test('API-JOB-03: GET /api/v1/jobs/:jobId trả về 400 nếu sai UUID và 200 nếu hợp lệ', async () => {
    const invalidRes = await request(app).get('/api/v1/jobs/not-a-uuid');
    expect(invalidRes.status).toBe(400);

    mockJobPostService.getJobPostById.mockResolvedValue({ jobId: JOB_ID, title: 'Backend Developer' });
    const validRes = await request(app).get(`/api/v1/jobs/${JOB_ID}`);
    expect(validRes.status).toBe(200);
    expect(validRes.body.data.jobId).toBe(JOB_ID);
  });

  test('API-JOB-04: POST /api/v1/jobs kiểm tra auth (401), role (403) và tạo thành công (201)', async () => {
    const validBody = {
      title: 'Senior Node.js Developer',
      description: 'Xây dựng hệ thống backend quy mô lớn với Node.js và PostgreSQL.',
      requirements: 'Ít nhất 3 năm kinh nghiệm Node.js',
      benefits: 'Bảo hiểm đầy đủ, thưởng tháng 13',
      salaryType: 'RANGE',
      salaryMin: 25000000,
      salaryMax: 40000000,
      province: 'Hồ Chí Minh',
      address: 'Quận 1, TP. Hồ Chí Minh',
      workMode: 'HYBRID',
      employmentType: 'FULL_TIME',
      jobLevel: 'SENIOR',
      educationLevel: 'UNIVERSITY',
    };

    const noAuthRes = await request(app).post('/api/v1/jobs').send(validBody);
    expect(noAuthRes.status).toBe(401);

    const forbiddenRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send(validBody);
    expect(forbiddenRes.status).toBe(403);

    mockJobPostService.createJobPost.mockResolvedValue({ jobId: JOB_ID, ...validBody });
    const okRes = await request(app)
      .post('/api/v1/jobs')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send(validBody);
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.jobId).toBe(JOB_ID);
  });

  test('API-JOB-05: PATCH /api/v1/jobs/:jobId/status trả về 400 khi status sai và 200 khi hợp lệ', async () => {
    const badRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'INVALID' });
    expect(badRes.status).toBe(400);

    mockJobPostService.updateJobPostStatus.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED' });
    const okRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}/status`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ status: 'PUBLISHED' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.status).toBe('PUBLISHED');
  });

  test('API-JOB-06: DELETE /api/v1/jobs/:jobId không còn được hỗ trợ (bỏ xóa cứng -> 404)', async () => {
    const recruiterRes = await request(app)
      .delete(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(recruiterRes.status).toBe(404);

    const adminRes = await request(app)
      .delete(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(404);
  });

  test('API-JOB-07: Saved Jobs API yêu cầu đăng nhập và hỗ trợ lưu/bỏ lưu', async () => {
    const noAuth = await request(app).post(`/api/v1/saved-jobs/${JOB_ID}`);
    expect(noAuth.status).toBe(401);

    mockSavedJobService.saveJob.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });
    const saveRes = await request(app)
      .post(`/api/v1/saved-jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(saveRes.status).toBe(201);

    mockSavedJobService.unsaveJob.mockResolvedValue(true);
    const unsaveRes = await request(app)
      .delete(`/api/v1/saved-jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(unsaveRes.status).toBe(200);
  });

  test('API-JOB-08: GET /api/v1/saved-jobs/count/:jobId công khai trả về 200', async () => {
    mockSavedJobService.getSavedCountByJob.mockResolvedValue({ jobId: JOB_ID, savedCount: 5 });
    const res = await request(app).get(`/api/v1/saved-jobs/count/${JOB_ID}`);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ jobId: JOB_ID, savedCount: 5 });
  });

  test('API-JOB-09: POST /api/v1/job-reports chỉ cho phép JOB_SEEKER', async () => {
    const reportBody = { jobId: JOB_ID, reason: 'FRAUD', description: 'Tin tuyển dụng yêu cầu đóng phí' };

    const forbidden = await request(app)
      .post('/api/v1/job-reports')
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send(reportBody);
    expect(forbidden.status).toBe(403);

    mockJobReportService.createReport.mockResolvedValue({ report: { reportId: REPORT_ID } });
    const okRes = await request(app)
      .post('/api/v1/job-reports')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send(reportBody);
    expect(okRes.status).toBe(201);
  });

  test('API-JOB-10: GET/PATCH /api/v1/job-reports chỉ cho phép ADMIN', async () => {
    const forbidden = await request(app)
      .get('/api/v1/job-reports')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(forbidden.status).toBe(403);

    mockJobReportService.getReports.mockResolvedValue({ data: [], pagination: { total: 0 } });
    const listRes = await request(app)
      .get('/api/v1/job-reports')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);

    mockJobReportService.updateReportStatus.mockResolvedValue({ reportId: REPORT_ID, status: 'RESOLVED' });
    const updateRes = await request(app)
      .patch(`/api/v1/job-reports/${REPORT_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED', adminNote: 'Đã xử lý' });
    expect(updateRes.status).toBe(200);
  });

  test('API-JOB-11: GET /api/v1/occupations trả về 200', async () => {
    mockOccupationService.getAllOccupations.mockResolvedValue([{ occupationName: 'Công nghệ thông tin' }]);
    const res = await request(app).get('/api/v1/occupations');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
  });

  test('API-JOB-12: GET /api/v1/jobs và /autocomplete trả về 200, /search trả về 400 nếu query không hợp lệ', async () => {
    mockJobPostService.getJobPosts.mockResolvedValue({
      jobs: [{ jobId: JOB_ID, title: 'Backend Developer' }],
      pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
    });
    const listRes = await request(app).get('/api/v1/jobs?page=1&limit=10');
    expect(listRes.status).toBe(200);
    expect(mockJobPostService.getJobPosts).toHaveBeenCalledTimes(1);

    mockJobPostService.autocompleteJobs.mockResolvedValue([{ text: 'Backend Developer', type: 'job_title' }]);
    const autoRes = await request(app).get('/api/v1/jobs/autocomplete?q=back');
    expect(autoRes.status).toBe(200);
    expect(autoRes.body.data).toHaveLength(1);

    const invalidSearch = await request(app).get('/api/v1/jobs/search?minSalary=50000000&maxSalary=10000000');
    expect(invalidSearch.status).toBe(400);
  });

  test('API-JOB-13: PATCH /api/v1/jobs/:jobId kiểm tra auth, role và cập nhật tin thành công', async () => {
    const noAuth = await request(app).patch(`/api/v1/jobs/${JOB_ID}`).send({ title: 'Updated' });
    expect(noAuth.status).toBe(401);

    const forbidden = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ title: 'Updated' });
    expect(forbidden.status).toBe(403);

    mockJobPostService.updateJobPost.mockResolvedValue({ jobId: JOB_ID, title: 'Senior Backend Engineer' });
    const okRes = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`)
      .send({ title: 'Senior Backend Engineer' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.title).toBe('Senior Backend Engineer');
    expect(mockJobPostService.updateJobPost).toHaveBeenCalledTimes(1);
  });

  test('API-JOB-14: GET /api/v1/jobs/my-jobs và /my-jobs/metrics chỉ cho phép RECRUITER', async () => {
    const forbidden = await request(app)
      .get('/api/v1/jobs/my-jobs')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(forbidden.status).toBe(403);

    mockJobPostService.getMyJobs.mockResolvedValue({ jobs: [], pagination: { total: 0 } });
    const myJobsRes = await request(app)
      .get('/api/v1/jobs/my-jobs')
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(myJobsRes.status).toBe(200);

    mockJobPostService.getRecruiterJobMetrics.mockResolvedValue({ totalJobs: 3, publishedJobs: 2 });
    const metricsRes = await request(app)
      .get('/api/v1/jobs/my-jobs/metrics')
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.data.totalJobs).toBe(3);
  });

  test('API-JOB-15: ADMIN được phép khóa job sang trạng thái BANNED (PATCH /api/v1/jobs/:jobId/status)', async () => {
    mockJobPostService.updateJobPostStatus.mockResolvedValue({ jobId: JOB_ID, status: 'BANNED' });
    const res = await request(app)
      .patch(`/api/v1/jobs/${JOB_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'BANNED' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('BANNED');
    expect(mockJobPostService.updateJobPostStatus).toHaveBeenCalledWith(
      JOB_ID,
      expect.any(String),
      'BANNED',
      'ADMIN'
    );
  });

  test('API-JOB-16: Saved Jobs hỗ trợ lấy danh sách, kiểm tra đơn lẻ và kiểm tra hàng loạt', async () => {
    mockSavedJobService.getSavedJobs.mockResolvedValue({ data: [{ jobId: JOB_ID }], pagination: { total: 1 } });
    const listRes = await request(app)
      .get('/api/v1/saved-jobs')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(listRes.status).toBe(200);

    mockSavedJobService.checkIsJobSaved.mockResolvedValue({ isSaved: true });
    const checkRes = await request(app)
      .get(`/api/v1/saved-jobs/check/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(checkRes.status).toBe(200);
    expect(checkRes.body.data.isSaved).toBe(true);

    mockSavedJobService.checkBatchSaved.mockResolvedValue({ [JOB_ID]: true });
    const batchRes = await request(app)
      .post('/api/v1/saved-jobs/check-batch')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ jobIds: [JOB_ID] });
    expect(batchRes.status).toBe(200);
    expect(batchRes.body.data[JOB_ID]).toBe(true);
  });

  test('API-JOB-17: Job Reports hỗ trợ my-reports (JOB_SEEKER) và getById, REJECTED, delete (ADMIN)', async () => {
    mockJobReportService.getMyReports.mockResolvedValue({ data: [{ reportId: REPORT_ID }], pagination: { total: 1 } });
    const myReportsRes = await request(app)
      .get('/api/v1/job-reports/my-reports')
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(myReportsRes.status).toBe(200);

    mockJobReportService.getReportById.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
    const detailRes = await request(app)
      .get(`/api/v1/job-reports/${REPORT_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(detailRes.status).toBe(200);

    mockJobReportService.updateReportStatus.mockResolvedValue({ reportId: REPORT_ID, status: 'REJECTED' });
    const rejectRes = await request(app)
      .patch(`/api/v1/job-reports/${REPORT_ID}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'REJECTED', adminNote: 'Không đủ căn cứ' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.data.status).toBe('REJECTED');

    mockJobReportService.deleteReport.mockResolvedValue({ reportId: REPORT_ID });
    const deleteRes = await request(app)
      .delete(`/api/v1/job-reports/${REPORT_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });

  test('API-JOB-18: Error Guessing - từ chối JWT hết hạn, sai chữ ký hoặc sai định dạng (401)', async () => {
    const expiredToken = signTestToken(RECRUITER_ID, 'RECRUITER', { expiresIn: -10 });
    const wrongSecretToken = signTestToken(RECRUITER_ID, 'RECRUITER', undefined, 'wrong_secret_key');

    const expiredRes = await request(app)
      .get('/api/v1/jobs/my-jobs')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);

    const wrongSigRes = await request(app)
      .get('/api/v1/jobs/my-jobs')
      .set('Authorization', `Bearer ${wrongSecretToken}`);
    expect(wrongSigRes.status).toBe(401);

    const malformedRes = await request(app)
      .get('/api/v1/jobs/my-jobs')
      .set('Authorization', 'Bearer malformed.jwt.token');
    expect(malformedRes.status).toBe(401);
  });

  test('API-JOB-19: BVA & Error Guessing - check-batch chặn mảng rỗng/vượt 100 và report lọc XSS trước khi vào service', async () => {
    const emptyBatch = await request(app)
      .post('/api/v1/saved-jobs/check-batch')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ jobIds: [] });
    expect(emptyBatch.status).toBe(400);

    const overLimitBatch = await request(app)
      .post('/api/v1/saved-jobs/check-batch')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({ jobIds: Array.from({ length: 101 }, () => JOB_ID) });
    expect(overLimitBatch.status).toBe(400);

    mockJobReportService.createReport.mockResolvedValue({ report: { reportId: REPORT_ID } });
    const xssRes = await request(app)
      .post('/api/v1/job-reports')
      .set('Authorization', `Bearer ${seekerToken}`)
      .send({
        jobId: JOB_ID,
        reason: 'FRAUD',
        description: '<script>alert("xss")</script>Thu phí phỏng vấn',
      });

    expect(xssRes.status).toBe(201);
    const passedPayload = mockJobReportService.createReport.mock.calls[0][1];
    expect(passedPayload.description).not.toContain('<script>');
    expect(passedPayload.description).toContain('&lt;script&gt;');
  });
});
