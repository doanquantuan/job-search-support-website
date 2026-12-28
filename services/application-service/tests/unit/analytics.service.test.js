import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { TEST_IDS } from '../helpers/testUtils.js';

const mockPrisma = {
  jobPost: {
    findMany: jest.fn(),
  },
  application: {
    count: jest.fn(),
    findMany: jest.fn(),
    groupBy: jest.fn(),
  },
};

const mockCompanyClient = {
  getCompanyIdByRecruiter: jest.fn(),
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

jest.unstable_mockModule('../../src/rabbitmq/companyClient.js', () => ({
  default: mockCompanyClient,
}));

const { default: analyticsService } = await import('../../src/services/analytics.service.js');

const { RECRUITER_ID, COMPANY_ID, JOB_ID, JOB_ID_2 } = TEST_IDS;

describe('AnalyticsService - Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('UT-ANA-01: Trả về cấu trúc rỗng an toàn cho cả 4 khung thời gian (7d, 30d, quarter, year) khi chưa có tin đăng', async () => {
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(COMPANY_ID);
    mockPrisma.jobPost.findMany.mockResolvedValue([]);

    const cases = [
      { timeRange: '7d', expectedBuckets: 7, labelPattern: /^(CN|T[2-7]) \(\d{2}\/\d{2}\)$/ },
      { timeRange: '30d', expectedBuckets: 4, labelPattern: /^Tuần [1-4]$/ },
      { timeRange: 'quarter', expectedBuckets: 3, labelPattern: /^Tháng \d+$/ },
      { timeRange: 'year', expectedBuckets: 4, labelPattern: /^Quý [1-4]$/ },
    ];

    for (const { timeRange, expectedBuckets, labelPattern } of cases) {
      const res = await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { timeRange });
      expect(res.timeRange).toBe(timeRange);
      expect(res.kpis.applications).toBe(0);
      expect(res.kpis.applicationsGrowth).toBe('+0%');
      expect(res.kpis.hired).toBe(0);
      expect(res.chart).toHaveLength(expectedBuckets);
      expect(res.chart[0].label).toMatch(labelPattern);
      expect(res.funnel).toHaveLength(5);
      expect(res.jobPerformances).toEqual([]);
      expect(res.insight).toMatch(/Chưa có dữ liệu tuyển dụng/);
    }
  });

  test('UT-ANA-02: Phân tách scope truy vấn theo companyId, recruiterId fallback và isAdmin + lọc jobId', async () => {
    mockPrisma.jobPost.findMany.mockResolvedValue([]);

    // Recruiter có companyId + jobId cụ thể
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValueOnce(COMPANY_ID);
    await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { jobId: JOB_ID });

    // Recruiter khi companyClient ném lỗi -> fallback sang recruiterId
    mockCompanyClient.getCompanyIdByRecruiter.mockRejectedValueOnce(new Error('RabbitMQ down'));
    await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { jobId: 'all' });

    // Admin -> bỏ qua companyClient và lấy toàn bộ
    mockCompanyClient.getCompanyIdByRecruiter.mockClear();
    await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { isAdmin: true });

    expect(mockPrisma.jobPost.findMany).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: {
          OR: [{ companyId: COMPANY_ID }, { recruiterId: RECRUITER_ID }],
          jobId: JOB_ID,
        },
      })
    );
    expect(mockPrisma.jobPost.findMany).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ where: { recruiterId: RECRUITER_ID } })
    );
    expect(mockPrisma.jobPost.findMany).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ where: {} })
    );
    expect(mockCompanyClient.getCompanyIdByRecruiter).not.toHaveBeenCalled();
  });

  test('UT-ANA-03: Tính toán đúng KPI tăng trưởng, gom biểu đồ theo bucket, phễu ATS và bảng hiệu quả theo tin', async () => {
    const now = new Date();
    const prevPeriodDate = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);

    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(COMPANY_ID);
    mockPrisma.jobPost.findMany.mockResolvedValue([
      { jobId: JOB_ID, title: 'Senior Node.js', status: 'PUBLISHED', createdAt: now },
      { jobId: JOB_ID_2, title: 'React Frontend', status: 'CLOSED', createdAt: now },
    ]);

    mockPrisma.application.count
      .mockResolvedValueOnce(6) // current=6
      .mockResolvedValueOnce(4); // prev=4 => +50%

    mockPrisma.application.findMany
      .mockResolvedValueOnce([
        // currentPeriodApps
        { applicationId: 'a1', appliedAt: now, jobId: JOB_ID },
        { applicationId: 'a2', appliedAt: now, jobId: JOB_ID },
        { applicationId: 'a3', appliedAt: now, jobId: JOB_ID_2 },
      ])
      .mockResolvedValueOnce([
        // allAppsInJobs
        { applicationId: 'a1', applicationStatus: 'APPLIED', appliedAt: now, statusHistories: [] },
        { applicationId: 'a2', applicationStatus: 'VIEWED', appliedAt: now, statusHistories: [] },
        { applicationId: 'a3', applicationStatus: 'REVIEWING', appliedAt: now, statusHistories: [] },
        { applicationId: 'a4', applicationStatus: 'INTERVIEW', appliedAt: now, statusHistories: [] },
        { applicationId: 'a5', applicationStatus: 'INTERVIEW', appliedAt: now, statusHistories: [] },
        { applicationId: 'a6', applicationStatus: 'HIRED', appliedAt: now, statusHistories: [] },
        { applicationId: 'a7', applicationStatus: 'HIRED', appliedAt: prevPeriodDate, statusHistories: [] },
        { applicationId: 'a8', applicationStatus: 'REJECTED', appliedAt: now, statusHistories: [] },
      ]);

    mockPrisma.application.groupBy.mockResolvedValue([
      { jobId: JOB_ID, _count: { applicationId: 6 } },
    ]);

    const res = await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { timeRange: '7d' });

    expect(res.kpis.applications).toBe(6);
    expect(res.kpis.applicationsGrowth).toBe('+50%');
    expect(res.kpis.hired).toBe(1);
    expect(res.kpis.hiredGrowth).toBe('+0 nhân sự thành công');
    expect(res.chart.reduce((sum, b) => sum + b.apps, 0)).toBe(3);

    const stageMap = Object.fromEntries(res.funnel.map((f) => [f.stage, f]));
    expect(stageMap.APPLIED.count).toBe(1);
    expect(stageMap.VIEWED.count).toBe(1);
    expect(stageMap.REVIEWING.count).toBe(1);
    expect(stageMap.INTERVIEW.count).toBe(2);
    expect(stageMap.INTERVIEW.pct).toBe(25); // 2/8 = 25% -> ổn định (15..29)
    expect(stageMap.HIRED.count).toBe(2);
    expect(res.insight).toMatch(/vận hành ổn định/);

    expect(res.jobPerformances).toHaveLength(2);
    expect(res.jobPerformances[0].apps).toBe(6);
    expect(res.jobPerformances[1].apps).toBe(0);
    expect(res.jobPerformances[0].industry).toBe('Chưa phân loại');
  });

  test('UT-ANA-04: Phân nhánh nhận xét (insight) khi tỷ lệ phỏng vấn >= 30% và < 15%, cùng tăng trưởng âm/100%', async () => {
    const now = new Date();
    mockCompanyClient.getCompanyIdByRecruiter.mockResolvedValue(null);
    mockPrisma.jobPost.findMany.mockResolvedValue([
      { jobId: JOB_ID, title: 'Backend Dev', status: 'PUBLISHED', createdAt: now },
    ]);
    mockPrisma.application.groupBy.mockResolvedValue([]);

    // Case A: interviewPct >= 30% và prevAppsCount = 0, currentAppsCount = 2 -> +100%
    mockPrisma.application.count.mockResolvedValueOnce(2).mockResolvedValueOnce(0);
    mockPrisma.application.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { applicationId: 'a1', applicationStatus: 'INTERVIEW', appliedAt: now },
        { applicationId: 'a2', applicationStatus: 'APPLIED', appliedAt: now },
      ]);

    const highRes = await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { timeRange: '30d' });
    expect(highRes.kpis.applicationsGrowth).toBe('+100%');
    expect(highRes.insight).toMatch(/cao hơn so với mặt bằng chung/);

    // Case B: interviewPct < 15% (0/2) và tăng trưởng âm (1 vs 4 => -75%)
    mockPrisma.application.count.mockResolvedValueOnce(1).mockResolvedValueOnce(4);
    mockPrisma.application.findMany
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        { applicationId: 'a1', applicationStatus: 'APPLIED', appliedAt: now },
        { applicationId: 'a2', applicationStatus: 'REJECTED', appliedAt: now },
      ]);

    const lowRes = await analyticsService.getRecruiterAnalytics(RECRUITER_ID, { timeRange: 'quarter' });
    expect(lowRes.kpis.applicationsGrowth).toBe('-75%');
    expect(lowRes.insight).toMatch(/xem xét tối ưu yêu cầu tuyển dụng/);
  });
});
