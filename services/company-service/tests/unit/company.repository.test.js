import { jest } from '@jest/globals';

const mockPrisma = {
  company: {
    findMany: jest.fn(),
    count: jest.fn(),
    groupBy: jest.fn(),
  },
  $queryRaw: jest.fn(),
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

const { default: companyRepository, PUBLIC_COMPANY_SELECT } = await import(
  '../../src/repositories/company.repository.js'
);

describe('CompanyRepository Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('findPublicList không có text filter dùng Prisma findMany với PUBLIC_COMPANY_SELECT và ép APPROVED', async () => {
    mockPrisma.company.findMany.mockResolvedValue([{ companyId: 'c1' }]);
    mockPrisma.company.count.mockResolvedValue(1);

    const res = await companyRepository.findPublicList({
      sizes: ['SIZE_1_50'],
      skip: 0,
      take: 6,
      sortBy: 'views',
    });

    expect(res).toEqual({ companies: [{ companyId: 'c1' }], total: 1 });
    expect(mockPrisma.company.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { verificationStatus: 'APPROVED', companySize: 'SIZE_1_50' },
        orderBy: [{ viewCount: 'desc' }, { createdAt: 'desc' }],
        select: PUBLIC_COMPANY_SELECT,
      })
    );
    expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
  });

  it('findPublicList có search dùng $queryRaw và đếm lại tổng khi trang rỗng với skip > 0', async () => {
    mockPrisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ totalCount: 3 }]);

    const res = await companyRepository.findPublicList({
      search: '100%_test\\company',
      province: 'ha noi',
      industryTermGroups: [['fintech']],
      skip: 12,
      take: 6,
    });

    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(res).toEqual({ companies: [], total: 3 });

    // Kiểm tra tham số binding đã escape ký tự đặc biệt LIKE (%, _, \)
    const firstCallValues = mockPrisma.$queryRaw.mock.calls[0].slice(1).flat();
    const serialized = JSON.stringify(firstCallValues);
    expect(serialized).toContain('100\\\\%\\\\_test\\\\\\\\company');
  });

  it('getVerificationStats tổng hợp đầy đủ các trạng thái', async () => {
    mockPrisma.company.groupBy.mockResolvedValue([
      { verificationStatus: 'PENDING', _count: { _all: 2 } },
      { verificationStatus: 'APPROVED', _count: { _all: 5 } },
      { verificationStatus: 'REJECTED', _count: { _all: 1 } },
    ]);

    const stats = await companyRepository.getVerificationStats();

    expect(stats).toEqual({
      ALL: 8,
      PENDING: 2,
      APPROVED: 5,
      REJECTED: 1,
      ADDITIONAL_INFO_REQUIRED: 0,
    });
  });
});
