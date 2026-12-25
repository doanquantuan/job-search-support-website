import { jest } from '@jest/globals';

const mockPrisma = {
  company: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    count: jest.fn(),
    groupBy: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  companyDocument: {
    create: jest.fn(),
  },
  companyVerification: {
    create: jest.fn(),
  },
  $queryRaw: jest.fn(),
  $transaction: jest.fn(),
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

  it('findPublicList hỗ trợ sortBy=name, nhiều sizes và take=null', async () => {
    mockPrisma.company.findMany.mockResolvedValue([{ companyId: 'c1' }]);
    mockPrisma.company.count.mockResolvedValue(1);

    const res = await companyRepository.findPublicList({
      sizes: ['SIZE_1_50', 'SIZE_51_200'],
      sortBy: 'name',
      order: 'asc',
      skip: 0,
      take: null,
    });

    expect(res.total).toBe(1);
    expect(mockPrisma.company.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          verificationStatus: 'APPROVED',
          companySize: { in: ['SIZE_1_50', 'SIZE_51_200'] },
        },
        orderBy: { companyName: 'asc' },
      })
    );
  });

  it('suggestPublicCompanies, findPublicIdsForJobSort & findPublicByIds phủ đầy đủ nhánh Prisma và $queryRaw', async () => {
    mockPrisma.$queryRaw.mockResolvedValueOnce([{ companyId: 'c1', companyName: 'FPT Software' }]);
    const suggestions = await companyRepository.suggestPublicCompanies({ q: 'fpt', limit: 5 });
    expect(suggestions).toHaveLength(1);

    mockPrisma.company.findMany.mockResolvedValueOnce([{ companyId: 'c1', viewCount: 10 }]);
    const idsNoText = await companyRepository.findPublicIdsForJobSort({ sizes: ['SIZE_1_50'] });
    expect(idsNoText).toHaveLength(1);

    mockPrisma.$queryRaw.mockResolvedValueOnce([{ companyId: 'c2', viewCount: 5 }]);
    const idsWithText = await companyRepository.findPublicIdsForJobSort({
      search: 'fpt',
      sizes: ['SIZE_1_50', 'SIZE_51_200'],
    });
    expect(idsWithText).toHaveLength(1);

    expect(await companyRepository.findPublicByIds([])).toEqual([]);
    mockPrisma.company.findMany.mockResolvedValueOnce([
      { companyId: 'c2', companyName: 'B' },
      { companyId: 'c1', companyName: 'A' },
    ]);
    const ordered = await companyRepository.findPublicByIds(['c1', 'c2']);
    expect(ordered.map((c) => c.companyId)).toEqual(['c1', 'c2']);
  });

  it('findAdminList hỗ trợ cả nhánh không search (Prisma) và nhánh có search ($queryRaw)', async () => {
    mockPrisma.company.findMany.mockResolvedValueOnce([{ companyId: 'c-adm-1' }]);
    mockPrisma.company.count.mockResolvedValueOnce(1);

    const noSearch = await companyRepository.findAdminList({
      verificationStatus: 'PENDING',
      skip: 0,
      take: 10,
    });
    expect(noSearch).toEqual({ companies: [{ companyId: 'c-adm-1' }], total: 1 });

    mockPrisma.$queryRaw.mockResolvedValueOnce([
      {
        companyId: 'c-adm-2',
        companyName: 'Admin Corp',
        totalCount: 2,
        lvVerificationId: 'v-1',
        lvStatus: 'REJECTED',
        lvRejectionReason: 'Mờ',
        lvAdminNote: 'Note',
        lvVerifiedBy: 'admin-1',
        lvVerifiedAt: new Date('2026-12-01T00:00:00Z'),
        lvCreatedAt: new Date('2026-12-01T00:00:00Z'),
      },
    ]);
    const withSearch = await companyRepository.findAdminList({
      search: '0101',
      verificationStatus: 'ALL',
      skip: 0,
      take: 10,
    });
    expect(withSearch.total).toBe(2);
    expect(withSearch.companies[0].verifications).toHaveLength(1);

    // Trang rỗng với skip > 0 -> đếm lại tổng
    mockPrisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ totalCount: 4 }]);
    const emptySkip = await companyRepository.findAdminList({
      search: '0101',
      verificationStatus: 'REJECTED',
      skip: 20,
      take: 10,
    });
    expect(emptySkip).toEqual({ companies: [], total: 4 });
  });

  it('findById, findByRecruiterId, findByTaxCode, incrementViewCount, updateCompany, createCompany & updateVerificationStatus', async () => {
    mockPrisma.company.findUnique.mockResolvedValueOnce({ companyId: 'c1' });
    expect(await companyRepository.findById('c1')).toEqual({ companyId: 'c1' });

    mockPrisma.company.findFirst.mockResolvedValueOnce({ companyId: 'c1' });
    expect(await companyRepository.findByRecruiterId('r1')).toEqual({ companyId: 'c1' });

    mockPrisma.company.findUnique.mockResolvedValueOnce({ companyId: 'c1' });
    expect(await companyRepository.findByTaxCode('0101')).toEqual({ companyId: 'c1' });

    mockPrisma.company.update.mockResolvedValueOnce({ companyId: 'c1', viewCount: 11 });
    expect(await companyRepository.incrementViewCount('c1')).toEqual({ companyId: 'c1', viewCount: 11 });

    mockPrisma.company.update.mockResolvedValueOnce({ companyId: 'c1', companyName: 'Updated' });
    expect(await companyRepository.updateCompany('c1', { companyName: 'Updated' })).toEqual({
      companyId: 'c1',
      companyName: 'Updated',
    });

    const tx = {
      company: {
        create: jest.fn().mockResolvedValue({ companyId: 'c-new' }),
        findUnique: jest.fn().mockResolvedValue({ companyId: 'c-new', documents: [], verifications: [] }),
        update: jest.fn().mockResolvedValue({ companyId: 'c-new', verificationStatus: 'APPROVED' }),
      },
      companyDocument: { create: jest.fn().mockResolvedValue({}) },
      companyVerification: { create: jest.fn().mockResolvedValue({}) },
    };
    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));

    const created = await companyRepository.createCompany({
      companyData: { companyName: 'New Co' },
      documentData: { fileName: 'gpkd.pdf', fileUrl: 'licenses/gpkd.pdf' },
    });
    expect(created.companyId).toBe('c-new');
    expect(tx.companyDocument.create).toHaveBeenCalled();

    const verified = await companyRepository.updateVerificationStatus('c-new', {
      status: 'APPROVED',
      adminNote: 'OK',
      verifiedBy: 'admin-1',
    });
    expect(verified.verificationStatus).toBe('APPROVED');
    expect(tx.companyVerification.create).toHaveBeenCalled();
  });
});
