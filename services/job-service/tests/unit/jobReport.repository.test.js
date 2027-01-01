import { describe, test, expect, jest, beforeAll, beforeEach } from '@jest/globals';
import { TEST_IDS, createReportPrismaMock } from '../helpers/testMocks.js';

const { mockTx, mockPrisma } = createReportPrismaMock(jest);

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

let jobReportRepository;

beforeAll(async () => {
  const mod = await import('../../src/repositories/jobReport.repository.js');
  jobReportRepository = mod.default;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockPrisma.$transaction.mockImplementation(async (cb) => cb(mockTx));
});

const { JOB_ID, USER_ID, REPORT_ID, ADMIN_ID } = TEST_IDS;

describe('JobReportRepository - Unit Tests', () => {
  describe('create (ngưỡng riskScore & tự động ẩn job)', () => {
    test('giữ trạng thái NORMAL và không ẩn job khi riskScore sát dưới biên 4.0 (3.99)', async () => {
      mockTx.jobReport.create.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
      mockTx.jobReportSummary.upsert.mockResolvedValue({
        jobId: JOB_ID,
        totalReports: 2,
        pendingReports: 2,
        riskScore: 3.99,
        moderationStatus: 'NORMAL',
      });

      const result = await jobReportRepository.create({
        jobId: JOB_ID,
        reportedBy: USER_ID,
        reason: 'OTHER',
        weight: 1.6,
      });

      expect(result.autoHiddenTriggered).toBe(false);
      expect(result.summary.moderationStatus).toBe('NORMAL');
      expect(mockTx.jobReportSummary.updateMany).not.toHaveBeenCalled();
      expect(mockTx.jobPost.update).not.toHaveBeenCalled();
    });

    test('chuyển FLAGGED_UNDER_REVIEW đúng tại biên 4.0 và chưa ẩn job khi sát dưới biên 10.0 (9.99)', async () => {
      mockTx.jobReport.create.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
      mockTx.jobReportSummary.upsert.mockResolvedValueOnce({
        jobId: JOB_ID,
        totalReports: 3,
        pendingReports: 3,
        riskScore: 4.0,
        moderationStatus: 'NORMAL',
      });
      mockTx.jobReportSummary.updateMany.mockResolvedValueOnce({ count: 1 });

      const atFour = await jobReportRepository.create({
        jobId: JOB_ID,
        reportedBy: USER_ID,
        reason: 'FAKE_INFORMATION',
        weight: 1.5,
      });

      expect(atFour.autoHiddenTriggered).toBe(false);
      expect(atFour.summary.moderationStatus).toBe('FLAGGED_UNDER_REVIEW');
      expect(mockTx.jobReportSummary.updateMany).toHaveBeenCalledWith({
        where: { jobId: JOB_ID, moderationStatus: 'NORMAL' },
        data: { moderationStatus: 'FLAGGED_UNDER_REVIEW' },
      });
      expect(mockTx.jobPost.update).not.toHaveBeenCalled();

      mockTx.jobReportSummary.upsert.mockResolvedValueOnce({
        jobId: JOB_ID,
        totalReports: 5,
        pendingReports: 5,
        riskScore: 9.99,
        moderationStatus: 'FLAGGED_UNDER_REVIEW',
      });

      const belowTen = await jobReportRepository.create({
        jobId: JOB_ID,
        reportedBy: USER_ID,
        reason: 'FRAUD',
        weight: 1.9,
      });

      expect(belowTen.autoHiddenTriggered).toBe(false);
      expect(belowTen.summary.moderationStatus).toBe('FLAGGED_UNDER_REVIEW');
      expect(mockTx.jobPost.update).not.toHaveBeenCalled();
    });

    test('tự động chuyển job sang AUTO_HIDDEN đúng tại biên 10.0', async () => {
      mockTx.jobReport.create.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
      mockTx.jobReportSummary.upsert.mockResolvedValue({
        jobId: JOB_ID,
        totalReports: 6,
        pendingReports: 6,
        riskScore: 10.0,
        moderationStatus: 'FLAGGED_UNDER_REVIEW',
      });
      mockTx.jobReportSummary.updateMany.mockResolvedValue({ count: 1 });
      mockTx.jobPost.update.mockResolvedValue({ jobId: JOB_ID, status: 'AUTO_HIDDEN' });

      const result = await jobReportRepository.create({
        jobId: JOB_ID,
        reportedBy: USER_ID,
        reason: 'FRAUD',
        weight: 1.9,
      });

      expect(result.autoHiddenTriggered).toBe(true);
      expect(result.summary.moderationStatus).toBe('AUTO_HIDDEN');
      expect(mockTx.jobReportSummary.updateMany).toHaveBeenCalledWith({
        where: {
          jobId: JOB_ID,
          moderationStatus: { in: ['NORMAL', 'FLAGGED_UNDER_REVIEW'] },
        },
        data: { moderationStatus: 'AUTO_HIDDEN' },
      });
      expect(mockTx.jobPost.update).toHaveBeenCalledWith({
        where: { jobId: JOB_ID },
        data: { status: 'AUTO_HIDDEN' },
      });
    });

    test('không kích hoạt auto-hide lần hai nếu job đã ở trạng thái AUTO_HIDDEN', async () => {
      mockTx.jobReport.create.mockResolvedValue({ reportId: REPORT_ID, jobId: JOB_ID });
      mockTx.jobReportSummary.upsert.mockResolvedValue({
        jobId: JOB_ID,
        totalReports: 7,
        pendingReports: 7,
        riskScore: 12.1,
        moderationStatus: 'AUTO_HIDDEN',
      });
      mockTx.jobReportSummary.updateMany.mockResolvedValue({ count: 0 });

      const result = await jobReportRepository.create({
        jobId: JOB_ID,
        reportedBy: USER_ID,
        reason: 'FRAUD',
        weight: 1.9,
      });

      expect(result.autoHiddenTriggered).toBe(false);
      expect(mockTx.jobPost.update).not.toHaveBeenCalled();
    });
  });

  describe('updateWithJobStatus (Admin xử lý report)', () => {
    test('khóa job (BANNED) và đồng bộ JobReportSummary khi shouldBanJob = true', async () => {
      mockTx.jobReport.update.mockResolvedValue({ reportId: REPORT_ID, status: 'RESOLVED' });
      mockTx.jobPost.update.mockResolvedValue({ jobId: JOB_ID, status: 'BANNED' });
      mockTx.jobReportSummary.updateMany.mockResolvedValue({ count: 1 });

      const result = await jobReportRepository.updateWithJobStatus(
        REPORT_ID,
        { status: 'RESOLVED', adminNote: 'Xác nhận lừa đảo', resolvedBy: ADMIN_ID },
        true,
        JOB_ID
      );

      expect(result.status).toBe('RESOLVED');
      expect(mockTx.jobPost.update).toHaveBeenCalledWith({
        where: { jobId: JOB_ID },
        data: { status: 'BANNED' },
      });
      expect(mockTx.jobReportSummary.updateMany).toHaveBeenCalledWith({
        where: { jobId: JOB_ID },
        data: { moderationStatus: 'BANNED' },
      });
    });

    test('không khóa job khi shouldBanJob = false (ví dụ REJECTED)', async () => {
      mockTx.jobReport.update.mockResolvedValue({ reportId: REPORT_ID, status: 'REJECTED' });

      const result = await jobReportRepository.updateWithJobStatus(
        REPORT_ID,
        { status: 'REJECTED', adminNote: 'Báo cáo không có căn cứ', resolvedBy: ADMIN_ID },
        false,
        JOB_ID
      );

      expect(result.status).toBe('REJECTED');
      expect(mockTx.jobPost.update).not.toHaveBeenCalled();
      expect(mockTx.jobReportSummary.updateMany).not.toHaveBeenCalled();
    });
  });
});
