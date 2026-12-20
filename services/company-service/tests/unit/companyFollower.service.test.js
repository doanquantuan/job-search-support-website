import { jest } from '@jest/globals';

const mockFollowerRepo = {
  follow: jest.fn(),
  unfollow: jest.fn(),
  isFollowing: jest.fn(),
  findFollowedCompaniesByUserId: jest.fn(),
  findFollowerUserIds: jest.fn(),
};

const mockCompanyRepo = {
  findById: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/companyFollower.repository.js', () => ({
  default: mockFollowerRepo,
}));

jest.unstable_mockModule('../../src/repositories/company.repository.js', () => ({
  default: mockCompanyRepo,
}));

const { default: companyFollowerService } = await import(
  '../../src/services/companyFollower.service.js'
);

describe('CompanyFollowerService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
  });

  it('followCompany ném NotFoundError nếu công ty không tồn tại và follow idempotent nếu tồn tại', async () => {
    mockCompanyRepo.findById.mockResolvedValueOnce(null);
    await expect(companyFollowerService.followCompany('user-1', 'missing')).rejects.toThrow(
      'Công ty không tồn tại'
    );

    const followedAt = new Date('2026-12-01T00:00:00Z');
    mockCompanyRepo.findById.mockResolvedValueOnce({ companyId: 'comp-1' });
    mockFollowerRepo.follow.mockResolvedValueOnce({ followedAt });

    const res = await companyFollowerService.followCompany('user-1', 'comp-1');
    expect(res).toEqual({
      success: true,
      isFollowing: true,
      companyId: 'comp-1',
      followedAt,
    });
  });

  it('unfollowCompany gọi repository và trả trạng thái isFollowing=false', async () => {
    mockFollowerRepo.unfollow.mockResolvedValue({ count: 1 });
    const res = await companyFollowerService.unfollowCompany('user-1', 'comp-1');
    expect(mockFollowerRepo.unfollow).toHaveBeenCalledWith('comp-1', 'user-1');
    expect(res).toEqual({ success: true, isFollowing: false, companyId: 'comp-1' });
  });

  it('getFollowingCompanies map đúng dữ liệu công ty kèm activeJobsCount', async () => {
    mockFollowerRepo.findFollowedCompaniesByUserId.mockResolvedValue({
      items: [
        {
          companyId: 'comp-1',
          followedAt: new Date('2026-12-01T00:00:00Z'),
          company: {
            companyName: 'VNG Corporation',
            province: 'TP. Hồ Chí Minh',
            industry: 'Công nghệ thông tin',
            companySize: 'SIZE_1001_5000',
            verificationStatus: 'APPROVED',
          },
        },
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { 'comp-1': 6 } }),
    });

    const res = await companyFollowerService.getFollowingCompanies('user-1', { page: 1 });
    expect(res.items[0]).toMatchObject({
      companyId: 'comp-1',
      companyName: 'VNG Corporation',
      activeJobsCount: 6,
    });
  });
});
