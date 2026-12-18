import { jest, describe, test, expect, beforeAll, beforeEach } from '@jest/globals';

const mockEsSearch = jest.fn();
const mockFindMany = jest.fn();
const mockGetCompaniesBatch = jest.fn();

jest.unstable_mockModule('../../src/config/elasticsearch.js', () => ({
  default: {
    search: mockEsSearch,
    indices: { exists: jest.fn(), create: jest.fn() },
    index: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    bulk: jest.fn(),
    count: jest.fn(),
  },
}));

jest.unstable_mockModule('../../src/repositories/jobPost.repository.js', () => ({
  default: {
    findMany: mockFindMany,
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
}));

jest.unstable_mockModule('../../src/rabbitmq/companyConsumer.js', () => ({
  default: {
    getCompaniesBatch: mockGetCompaniesBatch,
    getCompanyById: jest.fn(),
    getCompanyName: jest.fn(),
    getRecruiterCompanyId: jest.fn(),
  },
}));

jest.unstable_mockModule('../../src/rabbitmq/jobPublisher.js', () => ({
  publishJobCreated: jest.fn(),
  publishJobUpdated: jest.fn(),
  publishJobDeleted: jest.fn(),
  publishJobStatusChanged: jest.fn(),
  matchAndNotifyCandidates: jest.fn(),
  notifyCompanyFollowers: jest.fn(),
}));

let jobPostService;

beforeAll(async () => {
  const mod = await import('../../src/services/jobPost.service.js');
  jobPostService = mod.default;
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Job Search Optimization & Filter Accuracy', () => {
  test('bỏ qua RPC lấy công ty khi ES đã có companyName và companyLogo', async () => {
    mockEsSearch.mockResolvedValue({
      hits: {
        total: { value: 1 },
        hits: [
          {
            _id: 'job-1',
            _score: 10,
            _source: {
              jobId: 'job-1',
              title: 'Backend Engineer',
              companyId: 'comp-1',
              companyName: 'Tech Corp',
              companyLogo: 'https://cdn.example.com/logo.png',
              salaryType: 'RANGE',
              salaryMin: 20000000,
              salaryMax: 35000000,
              status: 'PUBLISHED',
            },
          },
        ],
      },
    });

    const result = await jobPostService.searchJobs({ keyword: 'backend' });

    expect(mockGetCompaniesBatch).not.toHaveBeenCalled();
    expect(result.jobs[0].companyName).toBe('Tech Corp');
    expect(result.jobs[0].logo).toBe('https://cdn.example.com/logo.png');
  });

  test('ES áp dụng lọc lương khi không truyền salaryType và lọc deadline cho tin PUBLISHED', async () => {
    mockEsSearch.mockResolvedValue({ hits: { total: { value: 0 }, hits: [] } });
    mockFindMany.mockResolvedValue({ total: 0, jobs: [] });

    await jobPostService.searchJobs({ minSalary: 15000000, maxSalary: 25000000 });

    const esFilters = mockEsSearch.mock.calls[0][0].query.bool.filter;
    expect(esFilters).toContainEqual({ term: { salaryType: 'RANGE' } });
    expect(esFilters).toContainEqual({ range: { salaryMax: { gte: 15000000 } } });
    expect(esFilters).toContainEqual({ range: { salaryMin: { lte: 25000000 } } });
    expect(JSON.stringify(esFilters)).toContain('"deadline"');
  });

  test('DB fallback giữ lại các filter đã parse từ truy vấn tự nhiên, lọc lương và lọc deadline', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    try {
      mockEsSearch.mockRejectedValueOnce(new Error('ES down'));
      mockFindMany.mockResolvedValue({ total: 0, jobs: [] });

      await jobPostService.searchJobs({
        keyword: 'backend remote hà nội',
        minSalary: 15000000,
        maxSalary: 25000000,
      });

      const dbWhere = mockFindMany.mock.calls[0][0].where;
      expect(dbWhere.workMode).toBe('REMOTE');
      expect(dbWhere.province.contains.toLowerCase()).toContain('hà nội');
      expect(dbWhere.salaryType).toBe('RANGE');
      expect(JSON.stringify(dbWhere)).toContain('"salaryMax":{"gte":15000000}');
      expect(JSON.stringify(dbWhere)).toContain('"salaryMin":{"lte":25000000}');
      expect(JSON.stringify(dbWhere)).toContain('"deadline"');
    } finally {
      warnSpy.mockRestore();
      errSpy.mockRestore();
    }
  });
});
