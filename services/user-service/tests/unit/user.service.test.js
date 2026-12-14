import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const mockUserRepository = {
  findRecruiterByUserId: jest.fn(),
  findAdminByUserId: jest.fn(),
  findJobSeekerByUserId: jest.fn(),
  findProfileByUserId: jest.fn(),
};

const mockFileService = {
  normalizeUrl: jest.fn((url) => `https://cdn.example.com/${url}`),
};

jest.unstable_mockModule('../../src/repositories/user.repository.js', () => ({
  default: mockUserRepository,
}));

jest.unstable_mockModule('../../src/services/file.service.js', () => ({
  default: mockFileService,
}));

const { default: userService } = await import('../../src/services/user.service.js');
const { BadRequestError, NotFoundError } = await import('#shared/utils/errors.util.js');

describe('UserService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('USR-01: Ném BadRequestError khi thiếu userId', async () => {
    await expect(userService.getProfile({ userId: null, role: 'JOB_SEEKER' }))
      .rejects.toThrow(BadRequestError);
  });

  test('USR-02: Lấy hồ sơ RECRUITER thành công và chuẩn hóa avatar URL', async () => {
    mockUserRepository.findRecruiterByUserId.mockResolvedValue({
      id: 'rec-1',
      user: { avatar: 'avatars/rec.png' },
    });

    const result = await userService.getProfile({ userId: 'u1', role: 'recruiter' });

    expect(result.role).toBe('RECRUITER');
    expect(result.user.avatar).toBe('https://cdn.example.com/avatars/rec.png');
  });

  test('USR-03: Lấy hồ sơ ADMIN thành công hoặc ném NotFoundError khi không tồn tại', async () => {
    mockUserRepository.findAdminByUserId.mockResolvedValueOnce({
      id: 'adm-1',
      user: { avatar: 'avatars/adm.png' },
    });

    const result = await userService.getProfile({ userId: 'u2', role: 'ADMIN' });
    expect(result.role).toBe('ADMIN');

    mockUserRepository.findAdminByUserId.mockResolvedValueOnce(null);
    await expect(userService.getProfile({ userId: 'u2', role: 'ADMIN' }))
      .rejects.toThrow(NotFoundError);
  });

  test('USR-04: Lấy hồ sơ JOB_SEEKER hoặc fallback profile bảng jobSeeker', async () => {
    mockUserRepository.findJobSeekerByUserId.mockResolvedValueOnce({
      id: 'js-1',
      user: { avatar: 'avatars/js.png' },
    });

    const result = await userService.getProfile({ userId: 'u3', role: 'JOB_SEEKER' });
    expect(result.role).toBe('JOB_SEEKER');
    expect(result.user.avatar).toBe('https://cdn.example.com/avatars/js.png');

    mockUserRepository.findJobSeekerByUserId.mockResolvedValueOnce(null);
    mockUserRepository.findProfileByUserId.mockResolvedValueOnce({ id: 'prof-1' });
    const fallback = await userService.getProfile({ userId: 'u3', role: 'JOB_SEEKER' });
    expect(fallback.profile.id).toBe('prof-1');
  });

  test('USR-05: Ném NotFoundError khi không tìm thấy hồ sơ ở bất kỳ bảng nào', async () => {
    mockUserRepository.findJobSeekerByUserId.mockResolvedValue(null);
    mockUserRepository.findProfileByUserId.mockResolvedValue(null);
    mockUserRepository.findRecruiterByUserId.mockResolvedValue(null);
    mockUserRepository.findAdminByUserId.mockResolvedValue(null);

    await expect(userService.getProfile({ userId: 'u4' }))
      .rejects.toThrow(NotFoundError);
  });
});
