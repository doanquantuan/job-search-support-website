import { describe, test, expect, jest, beforeAll, beforeEach } from '@jest/globals';

const mockJobReportRepository = {
  findByJobAndReporter: jest.fn(),
  countReportsByReporterAndStatus: jest.fn(),
  create: jest.fn(),
  findMany: jest.fn(),
  findById: jest.fn(),
  updateWithJobStatus: jest.fn(),
  delete: jest.fn(),
};

const mockJobPostRepository = {
  findById: jest.fn(),
};

const mockRateLimiter = {
  checkRateLimit: jest.fn(),
};

const mockPublishJobStatusChanged = jest.fn().mockResolvedValue(true);
const mockPublishJobReportAlert = jest.fn().mockResolvedValue(true);
const mockPublishJobAutoHidden = jest.fn().mockResolvedValue(true);
const mockDeleteJobFromES = jest.fn().mockResolvedValue(true);

jest.unstable_mockModule('../../src/repositories/jobReport.repository.js', () => ({
  default: mockJobReportRepository,
}));
jest.unstable_mockModule('../../src/repositories/jobPost.repository.js', () => ({
  default: mockJobPostRepository,
}));
jest.unstable_mockModule('../../src/utils/rateLimiter.util.js', () => ({
  default: mockRateLimiter,
}));
jest.unstable_mockModule('../../src/rabbitmq/jobPublisher.js', () => ({
  publishJobStatusChanged: mockPublishJobStatusChanged,
  publishJobReportAlert: mockPublishJobReportAlert,
  publishJobAutoHidden: mockPublishJobAutoHidden,
}));
jest.unstable_mockModule('../../src/search/jobIndex.js', () => ({
  deleteJobFromES: mockDeleteJobFromES,
}));

let jobReportService;

beforeAll(async () => {
  const mod = await import('../../src/services/jobReport.service.js');
  jobReportService = mod.default;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockRateLimiter.checkRateLimit.mockResolvedValue({ allowed: true, count: 1, ttl: 3600 });
});

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const RECRUITER_ID = '99999999-9999-4999-8999-999999999991';
const ADMIN_ID = '99999999-9999-4999-8999-999999999999';
const JOB_ID = '11111111-1111-4111-8111-111111111111';
const REPORT_ID = '22222222-2222-4222-8222-222222222222';

describe('JobReportService - Unit Tests', () => {
  test('createReport báo lỗi BadRequestError khi vượt quá giới hạn rate limit', async () => {
    mockRateLimiter.checkRateLimit.mockResolvedValue({ allowed: false, count: 6, ttl: 600 });
    await expect(
      jobReportService.createReport(USER_ID, { jobId: JOB_ID, reason: 'FRAUD', description: 'Lừa đảo' })
    ).rejects.toThrow('vượt quá giới hạn gửi báo cáo');
  });

  test('createReport báo lỗi NotFoundError khi tin không tồn tại', async () => {
    mockJobPostRepository.findById.mockResolvedValue(null);
    await expect(
      jobReportService.createReport(USER_ID, { jobId: JOB_ID, reason: 'FRAUD' })
    ).rejects.toThrow('Tin tuyển dụng không tồn tại');
  });

  test('createReport báo lỗi khi tin không ở trạng thái PUBLISHED', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'CLOSED', userId: RECRUITER_ID });
    await expect(
      jobReportService.createReport(USER_ID, { jobId: JOB_ID, reason: 'FRAUD' })
    ).rejects.toThrow('đang được công khai');
  });

  test('createReport chặn tự báo cáo tin của chính mình', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', userId: USER_ID });
    await expect(
      jobReportService.createReport(USER_ID, { jobId: JOB_ID, reason: 'FRAUD' })
    ).rejects.toThrow('không thể tự gửi báo cáo');
  });

  test('createReport báo lỗi ConflictError khi đã báo cáo trước đó', async () => {
    mockJobPostRepository.findById.mockResolvedValue({ jobId: JOB_ID, status: 'PUBLISHED', userId: RECRUITER_ID });
    mockJobReportRepository.findByJobAndReporter.mockResolvedValue({ reportId: REPORT_ID });
    await expect(
      jobReportService.createReport(USER_ID, { jobId: JOB_ID, reason: 'FRAUD' })
    ).rejects.toThrow('đã gửi báo cáo vi phạm');
  });

  test('createReport tạo báo cáo và kích hoạt auto-hide khi vượt ngưỡng riskScore', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      mockJobPostRepository.findById.mockResolvedValue({
        jobId: JOB_ID,
        title: 'Tuyển dụng gấp',
        status: 'PUBLISHED',
        userId: RECRUITER_ID,
        companyId: 'comp-1',
      });
      mockJobReportRepository.findByJobAndReporter.mockResolvedValue(null);
      mockJobReportRepository.countReportsByReporterAndStatus.mockResolvedValue(0);
      mockJobReportRepository.create.mockResolvedValue({
        report: { reportId: REPORT_ID },
        autoHiddenTriggered: true,
        summary: { riskScore: 11.2, totalReports: 8 },
      });

      const res = await jobReportService.createReport(USER_ID, {
        jobId: JOB_ID,
        reason: 'FRAUD',
        description: 'Yêu cầu đóng phí đặt cọc trước khi phỏng vấn',
      });

      expect(res.autoHiddenTriggered).toBe(true);
      expect(mockPublishJobStatusChanged).toHaveBeenCalledWith(JOB_ID, 'AUTO_HIDDEN');
      expect(mockDeleteJobFromES).toHaveBeenCalledWith(JOB_ID);
      expect(mockPublishJobReportAlert).toHaveBeenCalledTimes(1);
      expect(mockPublishJobAutoHidden).toHaveBeenCalledTimes(1);
    } finally {
      warnSpy.mockRestore();
    }
  });

  test('getReports và getMyReports phân trang đúng', async () => {
    mockJobReportRepository.findMany.mockResolvedValue({ total: 1, items: [{ reportId: REPORT_ID }] });

    const allRes = await jobReportService.getReports({ page: 1, limit: 10, status: 'PENDING' });
    expect(allRes.pagination).toEqual({ total: 1, page: 1, limit: 10, totalPages: 1 });
    expect(mockJobReportRepository.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'PENDING' } })
    );

    const myRes = await jobReportService.getMyReports(USER_ID, { page: 2, limit: 5 });
    expect(myRes.pagination.page).toBe(2);
    expect(mockJobReportRepository.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { reportedBy: USER_ID }, skip: 5, take: 5 })
    );
  });

  test('getReportById trả về báo cáo hoặc NotFoundError', async () => {
    mockJobReportRepository.findById.mockResolvedValueOnce({ reportId: REPORT_ID }).mockResolvedValueOnce(null);

    expect(await jobReportService.getReportById(REPORT_ID)).toEqual({ reportId: REPORT_ID });
    await expect(jobReportService.getReportById('missing')).rejects.toThrow('Báo cáo vi phạm không tồn tại');
  });

  test('updateReportStatus tự động đóng tin khi status là RESOLVED', async () => {
    mockJobReportRepository.findById.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
    mockJobReportRepository.updateWithJobStatus.mockResolvedValue({ reportId: REPORT_ID, status: 'RESOLVED' });

    const res = await jobReportService.updateReportStatus(REPORT_ID, ADMIN_ID, {
      status: 'RESOLVED',
      adminNote: 'Đã xác minh vi phạm',
    });

    expect(mockJobReportRepository.updateWithJobStatus).toHaveBeenCalledWith(
      REPORT_ID,
      expect.objectContaining({ status: 'RESOLVED', adminNote: 'Đã xác minh vi phạm', resolvedBy: ADMIN_ID }),
      true,
      JOB_ID
    );
    expect(res.status).toBe('RESOLVED');
  });

  test('deleteReport xóa báo cáo hoặc báo NotFoundError', async () => {
    mockJobReportRepository.findById.mockResolvedValueOnce({ reportId: REPORT_ID }).mockResolvedValueOnce(null);
    mockJobReportRepository.delete.mockResolvedValue({ reportId: REPORT_ID });

    expect(await jobReportService.deleteReport(REPORT_ID)).toEqual({ reportId: REPORT_ID });
    await expect(jobReportService.deleteReport('missing')).rejects.toThrow('Báo cáo vi phạm không tồn tại');
  });
});
