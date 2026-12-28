import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { validateProfile } from '../../src/middlewares/validate.middleware.js';
import { BadRequestError } from '#shared/utils/errors.util.js';

const mockPrisma = {
  user: {
    findUnique: jest.fn(),
  },
  jobSeeker: {
    findMany: jest.fn(),
  },
  profileSkill: {
    findMany: jest.fn(),
  },
  $transaction: jest.fn(),
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

jest.unstable_mockModule('../../src/services/file.service.js', () => ({
  default: {
    normalizeUrl: jest.fn((url) => url),
  },
}));

const { default: profileRepository } = await import('../../src/repositories/profile.repository.js');
const { default: skillRepository } = await import('../../src/repositories/skill.repository.js');

describe('validateProfile middleware - partial updates & contact fields', () => {
  test('giữ nguyên trường không gửi (không ép null) khi chỉ cập nhật jobSearchStatus', () => {
    const req = { body: { jobSearchStatus: 'NOT_LOOKING' } };
    const next = jest.fn();

    validateProfile(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({ jobSeekingStatus: 'NOT_LOOKING' });
    expect(req.body).not.toHaveProperty('avatar');
    expect(req.body).not.toHaveProperty('contactEmail');
    expect(req.body).not.toHaveProperty('phone');
    expect(req.body).not.toHaveProperty('dateOfBirth');
    expect(req.body).not.toHaveProperty('gender');
    expect(req.body).not.toHaveProperty('address');
    expect(req.body).not.toHaveProperty('githubUrl');
  });

  test('chấp nhận chuỗi rỗng cho các trường liên hệ tùy chọn, chuẩn hóa SĐT có dấu cách và không xóa avatar', () => {
    const req = {
      body: {
        fullName: '  Nguyễn Minh Anh  ',
        gender: 'FEMALE',
        contactEmail: '',
        phone: '0903 123 456',
        dateOfBirth: '',
        address: '  Quận 1, TP.HCM  ',
        githubUrl: '',
      },
    };
    const next = jest.fn();

    validateProfile(req, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.body).toEqual({
      fullName: 'Nguyễn Minh Anh',
      gender: 'FEMALE',
      contactEmail: null,
      phone: '0903123456',
      dateOfBirth: null,
      address: 'Quận 1, TP.HCM',
      githubUrl: null,
    });
    expect(req.body).not.toHaveProperty('avatar');
  });

  test('từ chối định dạng sai cho email, SĐT, ngày sinh, GitHub URL và trạng thái tìm việc', () => {
    const invalidBodies = [
      { contactEmail: 'not-an-email' },
      { phone: '12345' },
      { dateOfBirth: '2099-01-01' },
      { githubUrl: 'https://gitlab.com/user' },
      { jobSearchStatus: 'UNKNOWN' },
    ];

    for (const body of invalidBodies) {
      const req = { body };
      const next = jest.fn();
      validateProfile(req, {}, next);
      expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
    }
  });
});

describe('ProfileRepository - contact info persistence', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('updateInfo chỉ cập nhật jobSeeker khi chỉ đổi jobSeekingStatus, không chạm bảng profile/user', async () => {
    const tx = {
      user: { update: jest.fn() },
      jobSeeker: { upsert: jest.fn().mockResolvedValue({}) },
      profile: { upsert: jest.fn() },
    };
    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u-1',
      email: 'user@example.com',
      fullName: 'Nguyễn A',
      avatar: 'https://cdn/avatar.webp',
      jobSeeker: {
        jobSeekingStatus: 'NOT_LOOKING',
        profile: {
          userId: 'u-1',
          contactEmail: 'contact@example.com',
          phone: '0903123456',
          address: 'Hà Nội',
        },
      },
    });

    const result = await profileRepository.updateInfo({
      userId: 'u-1',
      data: { jobSeekingStatus: 'NOT_LOOKING' },
    });

    expect(tx.user.update).not.toHaveBeenCalled();
    expect(tx.profile.upsert).not.toHaveBeenCalled();
    expect(tx.jobSeeker.upsert).toHaveBeenCalledWith({
      where: { userId: 'u-1' },
      create: { userId: 'u-1', jobSeekingStatus: 'NOT_LOOKING' },
      update: { jobSeekingStatus: 'NOT_LOOKING' },
    });
    expect(result.phone).toBe('0903123456');
    expect(result.contactEmail).toBe('contact@example.com');
    expect(result.avatar).toBe('https://cdn/avatar.webp');
    expect(result.jobSearchStatus).toBe('NOT_LOOKING');
  });

  test('updateInfo dùng upsert để tự tạo bản ghi profile nếu chưa tồn tại và getInfo fallback email tài khoản', async () => {
    const tx = {
      user: { update: jest.fn().mockResolvedValue({}) },
      jobSeeker: { upsert: jest.fn().mockResolvedValue({}) },
      profile: { upsert: jest.fn().mockResolvedValue({}) },
    };
    mockPrisma.$transaction.mockImplementation(async (cb) => cb(tx));
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'u-2',
      email: 'real@example.com',
      fullName: 'Trần B',
      avatar: null,
      jobSeeker: {
        jobSeekingStatus: 'LOOKING',
        profile: {
          userId: 'u-2',
          contactEmail: null,
          phone: '0912345678',
          address: 'Đà Nẵng',
        },
      },
    });

    const result = await profileRepository.updateInfo({
      userId: 'u-2',
      data: { fullName: 'Trần B', phone: '0912345678', address: 'Đà Nẵng' },
    });

    expect(tx.profile.upsert).toHaveBeenCalledWith({
      where: { userId: 'u-2' },
      create: { userId: 'u-2', phone: '0912345678', address: 'Đà Nẵng' },
      update: { phone: '0912345678', address: 'Đà Nẵng' },
    });
    expect(result.contactEmail).toBe('real@example.com');
    expect(result.phone).toBe('0912345678');
  });
});

describe('SkillRepository - jobSeekingStatus filtering', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('findMatchingUserIdsBySkills loại trừ ứng viên NOT_LOOKING ở cả nhánh tìm theo kỹ năng và nhánh fallback', async () => {
    mockPrisma.profileSkill.findMany.mockResolvedValueOnce([{ userId: 'u-active' }]);

    const matched = await skillRepository.findMatchingUserIdsBySkills(['Node.js'], 10);
    expect(matched).toEqual(['u-active']);
    expect(mockPrisma.profileSkill.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          profile: {
            jobSeeker: { jobSeekingStatus: { not: 'NOT_LOOKING' } },
          },
        }),
      })
    );

    mockPrisma.profileSkill.findMany.mockResolvedValueOnce([]);
    mockPrisma.jobSeeker.findMany.mockResolvedValueOnce([{ userId: 'u-open' }]);

    const fallback = await skillRepository.findMatchingUserIdsBySkills(['Rust'], 5);
    expect(fallback).toEqual(['u-open']);
    expect(mockPrisma.jobSeeker.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { jobSeekingStatus: { not: 'NOT_LOOKING' } },
      })
    );
  });
});
