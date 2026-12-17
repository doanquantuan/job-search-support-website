
import { jest } from '@jest/globals';
import fs from 'fs';

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: {
    getInfo: jest.fn(),
    updateInfo: jest.fn(),
  },
}));

jest.unstable_mockModule('../../src/repositories/jobSeeker.repository.js', () => ({
  default: {
    findByUserId: jest.fn(),
    updateStatus: jest.fn(),
  },
}));

jest.unstable_mockModule('../../src/services/file.service.js', () => ({
  default: {
    processAvatarImage: jest.fn(),
    uploadProcessedImage: jest.fn(),
    deleteFile: jest.fn(),
    normalizeUrl: jest.fn((url) => url),
  },
}));

let profileService;
let mockProfileRepo;
let mockJobSeekerRepo;
let mockFileService;

beforeAll(async () => {
  const profileRepoMod = await import('../../src/repositories/profile.repository.js');
  mockProfileRepo = profileRepoMod.default;
  const jobSeekerRepoMod = await import('../../src/repositories/jobSeeker.repository.js');
  mockJobSeekerRepo = jobSeekerRepoMod.default;
  const fileServiceMod = await import('../../src/services/file.service.js');
  mockFileService = fileServiceMod.default;
  const serviceMod = await import('../../src/services/profile.service.js');
  profileService = serviceMod.default;
});

describe('profileService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getInfo trả về thông tin khi role là JOB_SEEKER và profile tồn tại', async () => {
    const fakeProfile = {
      userId: 'u1',
      fullName: 'Nguyễn A',
      avatar: 'url',
      contactEmail: 'a@gmail.com',
      phone: '123',
      dateOfBirth: '1990-01-01',
      gender: 'MALE',
      address: 'HN',
      githubUrl: 'https://github.com/a',
    };
    mockProfileRepo.getInfo.mockResolvedValue(fakeProfile);
    const result = await profileService.getInfo({ userId: 'u1', role: 'JOB_SEEKER' });
    expect(mockProfileRepo.getInfo).toHaveBeenCalledWith({ userId: 'u1' });
    expect(result).toEqual({
      id: fakeProfile.userId,
      fullName: fakeProfile.fullName,
      avatar: fakeProfile.avatar,
      contactEmail: fakeProfile.contactEmail,
      phone: fakeProfile.phone,
      dateOfBirth: fakeProfile.dateOfBirth,
      gender: fakeProfile.gender,
      address: fakeProfile.address,
      githubUrl: fakeProfile.githubUrl,
    });
  });

  test('getInfo trả về null khi profile không tồn tại', async () => {
    mockProfileRepo.getInfo.mockResolvedValue(null);
    const result = await profileService.getInfo({ userId: 'u2', role: 'JOB_SEEKER' });
    expect(result).toBeNull();
  });

  test('updateInfo cập nhật thành công khi profile tồn tại', async () => {
    mockProfileRepo.getInfo.mockResolvedValue({});
    mockProfileRepo.updateInfo.mockResolvedValue({ success: true });
    const data = { fullName: 'B' };
    const res = await profileService.updateInfo({ userId: 'u3', role: 'JOB_SEEKER', data });
    expect(mockProfileRepo.updateInfo).toHaveBeenCalledWith({ userId: 'u3', data });
    expect(res).toEqual({ success: true });
  });

  test('updateInfo throws NotFoundError khi profile không tồn tại', async () => {
    mockProfileRepo.getInfo.mockResolvedValue(null);
    await expect(
      profileService.updateInfo({ userId: 'u4', role: 'JOB_SEEKER', data: {} })
    ).rejects.toThrow('Profile không tồn tại');
  });

  test('uploadAvatar xử lý và cập nhật avatar thành công', async () => {
    const file = { path: '/tmp/avatar.png' };
    jest.spyOn(fs, 'existsSync').mockReturnValue(true);
    jest.spyOn(fs, 'unlinkSync').mockImplementation(() => {});
    const processed = { buffer: Buffer.from('data'), extension: 'webp', mimetype: 'image/webp' };
    mockFileService.processAvatarImage.mockResolvedValue(processed);
    mockFileService.uploadProcessedImage.mockResolvedValue({ url: 'https://cdn/avatar.webp' });
    mockFileService.deleteFile.mockResolvedValue({});
    mockProfileRepo.getInfo.mockResolvedValue({ avatar: 'oldUrl' });
    mockProfileRepo.updateInfo.mockResolvedValue({});
    const result = await profileService.uploadAvatar({ userId: 'u5', role: 'JOB_SEEKER', file });
    expect(mockFileService.processAvatarImage).toHaveBeenCalledWith(file.path, expect.any(Object));
    expect(mockFileService.uploadProcessedImage).toHaveBeenCalledWith(
      processed.buffer,
      processed.extension,
      processed.mimetype,
      'avatars'
    );
    expect(mockProfileRepo.updateInfo).toHaveBeenCalledWith({ userId: 'u5', data: { avatar: 'https://cdn/avatar.webp' } });
    expect(result).toEqual({ avatar: 'https://cdn/avatar.webp' });
    expect(mockFileService.deleteFile).toHaveBeenCalledWith('oldUrl');
    expect(fs.unlinkSync).toHaveBeenCalledWith(file.path);
  });

  test('deleteAvatar xóa avatar hiện tại và trả về thông báo', async () => {
    const current = { avatar: 'oldUrl' };
    mockProfileRepo.getInfo.mockResolvedValue(current);
    mockProfileRepo.updateInfo.mockResolvedValue({});
    mockFileService.deleteFile.mockResolvedValue({});
    const res = await profileService.deleteAvatar({ userId: 'u6', role: 'JOB_SEEKER' });
    expect(mockProfileRepo.updateInfo).toHaveBeenCalledWith({ userId: 'u6', data: { avatar: null } });
    expect(mockFileService.deleteFile).toHaveBeenCalledWith('oldUrl');
    expect(res).toEqual({ message: 'Xóa avatar thành công' });
  });

  test('updateJobSeekingStatus cập nhật trạng thái tìm việc thành công', async () => {
    mockJobSeekerRepo.findByUserId.mockResolvedValue({ userId: 'u7', jobSeekingStatus: 'LOOKING' });
    mockJobSeekerRepo.updateStatus.mockResolvedValue({ userId: 'u7', jobSeekingStatus: 'OPEN_TO_OFFER' });

    const res = await profileService.updateJobSeekingStatus({
      userId: 'u7',
      role: 'JOB_SEEKER',
      jobSeekingStatus: 'OPEN_TO_OFFER',
    });

    expect(mockJobSeekerRepo.findByUserId).toHaveBeenCalledWith('u7');
    expect(mockJobSeekerRepo.updateStatus).toHaveBeenCalledWith('u7', 'OPEN_TO_OFFER');
    expect(res).toEqual({ userId: 'u7', jobSeekingStatus: 'OPEN_TO_OFFER' });
  });

  test('updateJobSeekingStatus throws BadRequestError khi trạng thái không hợp lệ', async () => {
    await expect(
      profileService.updateJobSeekingStatus({
        userId: 'u7',
        role: 'JOB_SEEKER',
        jobSeekingStatus: 'INVALID_STATUS',
      })
    ).rejects.toThrow('Trạng thái tìm việc không hợp lệ');
  });

  test('updateJobSeekingStatus throws NotFoundError khi job seeker không tồn tại', async () => {
    mockJobSeekerRepo.findByUserId.mockResolvedValue(null);
    await expect(
      profileService.updateJobSeekingStatus({
        userId: 'u8',
        role: 'JOB_SEEKER',
        jobSeekingStatus: 'NOT_LOOKING',
      })
    ).rejects.toThrow('Hồ sơ ứng viên không tồn tại');
  });
});
