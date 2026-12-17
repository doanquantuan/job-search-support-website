import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { mockRedisAndBullMQ } from '../helpers/mockInfra.js';

mockRedisAndBullMQ(jest);

const mockUserRepository = {
  findRecruiterByUserId: jest.fn(),
  findAdminByUserId: jest.fn(),
  findJobSeekerByUserId: jest.fn(),
  findProfileByUserId: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
};

const mockEducationRepository = {
  findAllByUserId: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/user.repository.js', () => ({
  default: mockUserRepository,
}));

jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));

jest.unstable_mockModule('../../src/repositories/education.repository.js', () => ({
  default: mockEducationRepository,
}));

const { default: userController } = await import('../../src/controllers/user.controller.js');
const { default: educationController } = await import('../../src/controllers/education.controller.js');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('User Service - Layer Integration Tests (Controller -> Service)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('INT-01: userController.getProfile gọi userService và trả về profile job seeker', async () => {
    const profileData = {
      id: 'js_201',
      userId: 'seeker_201',
      user: { email: 'nguyenvana@gmail.com', avatar: null },
    };
    mockUserRepository.findJobSeekerByUserId.mockResolvedValue(profileData);

    const req = { user: { userId: 'seeker_201', role: 'JOB_SEEKER' } };
    const res = createMockRes();
    const next = jest.fn();

    await userController.getProfile(req, res, next);

    expect(mockUserRepository.findJobSeekerByUserId).toHaveBeenCalledWith('seeker_201');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: expect.any(Object) }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-02: educationController.getAllEducations gọi educationService và trả về danh sách học vấn', async () => {
    const educations = [{ id: 'edu_201', school: 'ĐH Bách Khoa TP.HCM' }];
    mockProfileRepository.findByUserId.mockResolvedValue({ id: 'prof_201', userId: 'seeker_201' });
    mockEducationRepository.findAllByUserId.mockResolvedValue(educations);

    const req = { user: { userId: 'seeker_201', role: 'JOB_SEEKER' } };
    const res = createMockRes();
    const next = jest.fn();

    await educationController.getAllEducations(req, res, next);

    expect(mockEducationRepository.findAllByUserId).toHaveBeenCalledWith('seeker_201');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: educations }));
    expect(next).not.toHaveBeenCalled();
  });
});
