import { describe, test, expect, jest, beforeAll, beforeEach } from '@jest/globals';

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const RECRUITER_ID = '99999999-9999-4999-8999-999999999991';
const ADMIN_ID = '99999999-9999-4999-8999-999999999999';
const COMPANY_ID = '88888888-8888-4888-8888-888888888881';
const JOB_ID = '11111111-1111-4111-8111-111111111111';
const REPORT_ID = '22222222-2222-4222-8222-222222222222';
const OCC_ID = '33333333-3333-4333-8333-333333333333';

const mockEsClient = {
  search: jest.fn(),
  index: jest.fn().mockResolvedValue({}),
  update: jest.fn().mockResolvedValue({}),
  delete: jest.fn().mockResolvedValue({}),
  bulk: jest.fn().mockResolvedValue({ items: [] }),
  count: jest.fn().mockResolvedValue({ count: 0 }),
  indices: { exists: jest.fn().mockResolvedValue(true), create: jest.fn() },
};

const mockJobPostRepository = {
  create: jest.fn(),
  findById: jest.fn(),
  findMany: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockSavedJobRepository = {
  findByUserAndJob: jest.fn(),
  create: jest.fn(),
  delete: jest.fn(),
  findByUserId: jest.fn(),
  findSavedJobIdsByUser: jest.fn(),
  countByJobId: jest.fn(),
};

const mockJobReportRepository = {
  findByJobAndReporter: jest.fn(),
  countReportsByReporterAndStatus: jest.fn(),
  create: jest.fn(),
  findMany: jest.fn(),
  findById: jest.fn(),
  updateWithJobStatus: jest.fn(),
  delete: jest.fn(),
};

const mockOccupationRepository = {
  findAll: jest.fn(),
  findById: jest.fn(),
  findByName: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockCompanyBroker = {
  getCompanyIdByUserId: jest.fn(),
  getCompanyById: jest.fn(),
  getCompaniesBatch: jest.fn(),
  getCompanyName: jest.fn(),
};

const mockJobPublisher = {
  publishJobCreated: jest.fn().mockResolvedValue(true),
  publishJobUpdated: jest.fn().mockResolvedValue(true),
  publishJobDeleted: jest.fn().mockResolvedValue(true),
  publishJobStatusChanged: jest.fn().mockResolvedValue(true),
  publishJobReportAlert: jest.fn().mockResolvedValue(true),
  publishJobAutoHidden: jest.fn().mockResolvedValue(true),
  matchAndNotifyCandidates: jest.fn().mockResolvedValue(true),
  notifyCompanyFollowers: jest.fn().mockResolvedValue(true),
};

const mockRateLimiter = {
  checkRateLimit: jest.fn().mockResolvedValue({ allowed: true, count: 1, ttl: 3600 }),
};

jest.unstable_mockModule('../../src/config/elasticsearch.js', () => ({ default: mockEsClient }));
jest.unstable_mockModule('../../src/repositories/jobPost.repository.js', () => ({ default: mockJobPostRepository }));
jest.unstable_mockModule('../../src/repositories/savedJob.repository.js', () => ({ default: mockSavedJobRepository }));
jest.unstable_mockModule('../../src/repositories/jobReport.repository.js', () => ({ default: mockJobReportRepository }));
jest.unstable_mockModule('../../src/repositories/occupation.repository.js', () => ({ default: mockOccupationRepository }));
jest.unstable_mockModule('../../src/rabbitmq/companyConsumer.js', () => ({ default: mockCompanyBroker }));
jest.unstable_mockModule('../../src/rabbitmq/jobPublisher.js', () => mockJobPublisher);
jest.unstable_mockModule('../../src/utils/rateLimiter.util.js', () => ({ default: mockRateLimiter }));

let jobPostController;
let savedJobController;
let jobReportController;
let occupationController;

beforeAll(async () => {
  jobPostController = (await import('../../src/controllers/jobPost.controller.js')).default;
  savedJobController = (await import('../../src/controllers/savedJob.controller.js')).default;
  jobReportController = (await import('../../src/controllers/jobReport.controller.js')).default;
  occupationController = (await import('../../src/controllers/occupation.controller.js')).default;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockRateLimiter.checkRateLimit.mockResolvedValue({ allowed: true, count: 1, ttl: 3600 });
});

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('Job Service - Layer Integration Tests', () => {
  test('INT-JOB-01: jobPostController.createJobPost tạo tin và gọi repository thành công', async () => {
    const payload = {
      title: 'Backend Node.js Developer',
      description: 'Phát triển microservices',
      salaryType: 'RANGE',
      salaryMin: 20000000,
      salaryMax: 30000000,
      province: 'Hồ Chí Minh',
      status: 'PUBLISHED',
    };
    mockCompanyBroker.getCompanyIdByUserId.mockResolvedValue(COMPANY_ID);
    mockCompanyBroker.getCompanyById.mockResolvedValue({ companyId: COMPANY_ID, companyName: 'Tech Corp', logo: 'https://cdn.example.com/logo.png' });
    mockJobPostRepository.create.mockResolvedValue({
      jobId: JOB_ID,
      userId: RECRUITER_ID,
      companyId: COMPANY_ID,
      ...payload,
    });

    const res = createMockRes();
    const next = jest.fn();

    await jobPostController.createJobPost({ user: { id: RECRUITER_ID, role: 'RECRUITER' }, body: payload }, res, next);

    expect(mockJobPostRepository.create).toHaveBeenCalledTimes(1);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-JOB-02: jobPostController.searchJobs dùng queryParser và trả kết quả từ Elasticsearch không cần RPC công ty', async () => {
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

    const res = createMockRes();
    const next = jest.fn();

    await jobPostController.searchJobs({ query: { keyword: 'Senior Backend remote Hà Nội' } }, res, next);

    expect(mockCompanyBroker.getCompaniesBatch).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'success',
        data: expect.objectContaining({
          source: 'elasticsearch',
          filters: expect.objectContaining({ province: 'Hà Nội', jobLevel: 'SENIOR', workMode: 'REMOTE' }),
        }),
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-JOB-03: jobPostController.searchJobs fallback sang PostgreSQL khi ES lỗi và giữ nguyên filter đã parse', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      mockEsClient.search.mockRejectedValueOnce(new Error('ES unavailable'));
      mockJobPostRepository.findMany.mockResolvedValue({ total: 0, jobs: [] });

      const res = createMockRes();
      const next = jest.fn();

      await jobPostController.searchJobs({ query: { keyword: 'NodeJS remote Hà Nội', minSalary: 15000000 } }, res, next);

      const dbWhere = mockJobPostRepository.findMany.mock.calls[0][0].where;
      expect(dbWhere.workMode).toBe('REMOTE');
      expect(dbWhere.salaryType).toBe('RANGE');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(next).not.toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });

  test('INT-JOB-04: jobPostController.updateJobPost chuyển lỗi khi recruiter không phải chủ sở hữu tin', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, userId: 'other-user', companyId: 'other-comp' });
    mockCompanyBroker.getCompanyIdByUserId.mockResolvedValue(COMPANY_ID);

    const next = jest.fn();
    await jobPostController.updateJobPost(
      { user: { id: RECRUITER_ID, role: 'RECRUITER' }, params: { jobId: JOB_ID }, body: { title: 'New Title' } },
      createMockRes(),
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].message).toContain('không có quyền');
  });

  test('INT-JOB-05: jobPostController.deleteJobPost xóa tin và xóa document Elasticsearch', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, userId: RECRUITER_ID, companyId: COMPANY_ID });
    mockJobPostRepository.delete.mockResolvedValue({ jobId: JOB_ID });

    const res = createMockRes();
    const next = jest.fn();

    await jobPostController.deleteJobPost(
      { user: { id: RECRUITER_ID, role: 'RECRUITER' }, params: { jobId: JOB_ID } },
      res,
      next
    );

    expect(mockJobPostRepository.delete).toHaveBeenCalledWith(JOB_ID);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-JOB-06: savedJobController lưu, kiểm tra và bỏ lưu tin tuyển dụng', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', deadline: null });
    mockSavedJobRepository.findByUserAndJob
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ userId: USER_ID, jobId: JOB_ID })
      .mockResolvedValueOnce({ userId: USER_ID, jobId: JOB_ID });
    mockSavedJobRepository.create.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });
    mockSavedJobRepository.delete.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });

    const next = jest.fn();

    const saveRes = createMockRes();
    await savedJobController.saveJob({ user: { id: USER_ID }, params: { jobId: JOB_ID } }, saveRes, next);
    expect(saveRes.status).toHaveBeenCalledWith(201);

    const checkRes = createMockRes();
    await savedJobController.checkIsJobSaved({ user: { id: USER_ID }, params: { jobId: JOB_ID } }, checkRes, next);
    expect(checkRes.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: { isSaved: true } }));

    const unsaveRes = createMockRes();
    await savedJobController.unsaveJob({ user: { id: USER_ID }, params: { jobId: JOB_ID } }, unsaveRes, next);
    expect(unsaveRes.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-JOB-07: savedJobController.saveJob chuyển ConflictError sang next khi tin đã lưu', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', deadline: null });
    mockSavedJobRepository.findByUserAndJob.mockResolvedValue({ userId: USER_ID, jobId: JOB_ID });

    const next = jest.fn();
    await savedJobController.saveJob({ user: { id: USER_ID }, params: { jobId: JOB_ID } }, createMockRes(), next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].message).toContain('đã lưu tin tuyển dụng này trước đó');
  });

  test('INT-JOB-08: jobReportController.createReport tạo báo cáo và kích hoạt auto-hide khi vượt ngưỡng', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      mockJobPostRepository.findById.mockResolvedValue({
        jobId: JOB_ID,
        title: 'Việc làm lừa đảo',
        status: 'PUBLISHED',
        userId: RECRUITER_ID,
        companyId: COMPANY_ID,
      });
      mockJobReportRepository.findByJobAndReporter.mockResolvedValue(null);
      mockJobReportRepository.countReportsByReporterAndStatus.mockResolvedValue(0);
      mockJobReportRepository.create.mockResolvedValue({
        report: { reportId: REPORT_ID },
        autoHiddenTriggered: true,
        summary: { riskScore: 10.5, totalReports: 7 },
      });

      const res = createMockRes();
      const next = jest.fn();

      await jobReportController.createReport(
        { user: { id: USER_ID }, body: { jobId: JOB_ID, reason: 'FRAUD', description: 'Đòi đóng tiền trước khi nhận việc' } },
        res,
        next
      );

      expect(res.status).toHaveBeenCalledWith(201);
      expect(mockJobPublisher.publishJobStatusChanged).toHaveBeenCalledWith(JOB_ID, 'AUTO_HIDDEN');
      expect(mockJobPublisher.publishJobReportAlert).toHaveBeenCalledTimes(1);
      expect(next).not.toHaveBeenCalled();
    } finally {
      warnSpy.mockRestore();
    }
  });

  test('INT-JOB-09: jobReportController.updateReportStatus cho admin đóng tin khi RESOLVED', async () => {
    mockJobReportRepository.findById.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
    mockJobReportRepository.updateWithJobStatus.mockResolvedValue({ reportId: REPORT_ID, status: 'RESOLVED' });

    const res = createMockRes();
    const next = jest.fn();

    await jobReportController.updateReportStatus(
      { user: { id: ADMIN_ID }, params: { reportId: REPORT_ID }, body: { status: 'RESOLVED', adminNote: 'Xác nhận vi phạm' } },
      res,
      next
    );

    expect(mockJobReportRepository.updateWithJobStatus).toHaveBeenCalledWith(
      REPORT_ID,
      expect.objectContaining({ status: 'RESOLVED', resolvedBy: ADMIN_ID }),
      true,
      JOB_ID
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-JOB-10: occupationController tạo và lấy danh sách ngành nghề', async () => {
    mockOccupationRepository.findByName.mockResolvedValue(null);
    mockOccupationRepository.create.mockResolvedValue({ occupationId: OCC_ID, occupationName: 'Công nghệ thông tin' });
    mockOccupationRepository.findAll.mockResolvedValue([{ occupationId: OCC_ID, occupationName: 'Công nghệ thông tin' }]);

    const next = jest.fn();

    const createRes = createMockRes();
    await occupationController.createOccupation({ body: { occupationName: 'Công nghệ thông tin' } }, createRes, next);
    expect(createRes.status).toHaveBeenCalledWith(201);

    const listRes = createMockRes();
    await occupationController.getAllOccupations({}, listRes, next);
    expect(listRes.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });
});
