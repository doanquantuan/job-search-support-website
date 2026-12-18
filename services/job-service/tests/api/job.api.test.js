import { describe, test, expect, jest, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_jwt_access_secret_key_123456789';
process.env.JWT_ACCESS_SECRET = JWT_SECRET;

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const RECRUITER_ID = '99999999-9999-4999-8999-999999999991';
const ADMIN_ID = '99999999-9999-4999-8999-999999999999';
const JOB_ID = '11111111-1111-4111-8111-111111111111';
const REPORT_ID = '22222222-2222-4222-8222-222222222222';

const seekerToken = jwt.sign({ id: USER_ID, userId: USER_ID, role: 'JOB_SEEKER' }, JWT_SECRET);
const recruiterToken = jwt.sign({ id: RECRUITER_ID, userId: RECRUITER_ID, role: 'RECRUITER' }, JWT_SECRET);
const adminToken = jwt.sign({ id: ADMIN_ID, userId: ADMIN_ID, role: 'ADMIN' }, JWT_SECRET);

class MockRedis {
  on() {}
  get() {}
  set() {}
  del() {}
  quit() {}
}

jest.unstable_mockModule('ioredis', () => ({ Redis: MockRedis, default: MockRedis }));
jest.unstable_mockModule('bullmq', () => ({
  Queue: class { add() {} close() {} },
  Worker: class { on() {} close() {} },
}));

const mockJobPostService = {
  getJobPosts: jest.fn(),
  searchJobs: jest.fn(),
  autocompleteJobs: jest.fn(),
  getMyJobs: jest.fn(),
  getRecruiterJobMetrics: jest.fn(),
  getJobPostById: jest.fn(),
  createJobPost: jest.fn(),
  updateJobPost: jest.fn(),
  deleteJobPost: jest.fn(),
  updateJobPostStatus: jest.fn(),
  getRecommendationJobs: jest.fn(),
  getCompanyJobCountsInternal: jest.fn(),
  getSingleCompanyJobCountInternal: jest.fn(),
};

const mockSavedJobService = {
  saveJob: jest.fn(),
  unsaveJob: jest.fn(),
  getSavedJobs: jest.fn(),
  checkIsJobSaved: jest.fn(),
  checkBatchSaved: jest.fn(),
  getSavedCountByJob: jest.fn(),
};

const mockJobReportService = {
  createReport: jest.fn(),
  getReports: jest.fn(),
  getMyReports: jest.fn(),
  getReportById: jest.fn(),
  updateReportStatus: jest.fn(),
  deleteReport: jest.fn(),
};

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

  test('API-JOB-06: DELETE /api/v1/jobs/:jobId từ chối JOB_SEEKER (403) và cho phép RECRUITER (200)', async () => {
    const forbiddenRes = await request(app)
      .delete(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${seekerToken}`);
    expect(forbiddenRes.status).toBe(403);

    mockJobPostService.deleteJobPost.mockResolvedValue(true);
    const okRes = await request(app)
      .delete(`/api/v1/jobs/${JOB_ID}`)
      .set('Authorization', `Bearer ${recruiterToken}`);
    expect(okRes.status).toBe(200);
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
});
