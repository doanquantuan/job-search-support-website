import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { mockRedisAndBullMQ } from '../helpers/mockInfra.js';

mockRedisAndBullMQ(jest);

const USER_ID = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const ADMIN_ID = '99999999-9999-4999-8999-999999999999';
const EDU_ID = '11111111-1111-4111-8111-111111111111';
const EXP_ID = '22222222-2222-4222-8222-222222222221';
const PROJ_ID = '33333333-3333-4333-8333-333333333331';
const CERT_ID = '44444444-4444-4444-8444-444444444441';
const AWARD_ID = '55555555-5555-4555-8555-555555555551';

const mockUserRepository = {
  findRecruiterByUserId: jest.fn(),
  findAdminByUserId: jest.fn(),
  findJobSeekerByUserId: jest.fn(),
  findProfileByUserId: jest.fn(),
};

const mockProfileRepository = {
  findByUserId: jest.fn(),
  getInfo: jest.fn(),
  updateInfo: jest.fn(),
};

const mockJobSeekerRepository = {
  findByUserId: jest.fn(),
  updateStatus: jest.fn(),
};

const mockEducationRepository = {
  findAllByUserId: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockExperienceRepository = {
  findAllByUserId: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockProjectRepository = {
  findAllByUserId: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockCertificateRepository = {
  findAllByUserId: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockAwardRepository = {
  findAllByUserId: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

const mockSkillRepository = {
  findAllByUserId: jest.fn(),
  findByName: jest.fn(),
  createSkill: jest.fn(),
  findByUserIdAndSkillId: jest.fn(),
  addProfileSkill: jest.fn(),
  removeProfileSkill: jest.fn(),
};

const mockCareerPreferenceRepository = {
  findByUserId: jest.fn(),
  create: jest.fn(),
  updateByUserId: jest.fn(),
};

const mockAdminUserRepository = {
  findAllUsers: jest.fn(),
  findUserDetailById: jest.fn(),
  updateUserStatus: jest.fn(),
  updateUserVerification: jest.fn(),
  updateRecruiterVerification: jest.fn(),
};

const mockPublish = jest.fn().mockResolvedValue(true);

jest.unstable_mockModule('../../src/repositories/user.repository.js', () => ({
  default: mockUserRepository,
}));
jest.unstable_mockModule('../../src/repositories/profile.repository.js', () => ({
  default: mockProfileRepository,
}));
jest.unstable_mockModule('../../src/repositories/jobSeeker.repository.js', () => ({
  default: mockJobSeekerRepository,
}));
jest.unstable_mockModule('../../src/repositories/education.repository.js', () => ({
  default: mockEducationRepository,
}));
jest.unstable_mockModule('../../src/repositories/experience.repository.js', () => ({
  default: mockExperienceRepository,
}));
jest.unstable_mockModule('../../src/repositories/project.repository.js', () => ({
  default: mockProjectRepository,
}));
jest.unstable_mockModule('../../src/repositories/certificate.repository.js', () => ({
  default: mockCertificateRepository,
}));
jest.unstable_mockModule('../../src/repositories/award.repository.js', () => ({
  default: mockAwardRepository,
}));
jest.unstable_mockModule('../../src/repositories/skill.repository.js', () => ({
  default: mockSkillRepository,
}));
jest.unstable_mockModule('../../src/repositories/careerPreference.repository.js', () => ({
  default: mockCareerPreferenceRepository,
}));
jest.unstable_mockModule('../../src/repositories/adminUser.repository.js', () => ({
  default: mockAdminUserRepository,
}));
jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: mockPublish,
}));

const { default: userController } = await import('../../src/controllers/user.controller.js');
const { default: profileController } = await import('../../src/controllers/profile.controller.js');
const { default: educationController } = await import('../../src/controllers/education.controller.js');
const { default: experienceController } = await import('../../src/controllers/experience.controller.js');
const { default: projectController } = await import('../../src/controllers/project.controller.js');
const { default: certificateController } = await import('../../src/controllers/certificate.controller.js');
const { default: awardController } = await import('../../src/controllers/award.controller.js');
const { default: skillController } = await import('../../src/controllers/skill.controller.js');
const { default: careerPreferenceController } = await import('../../src/controllers/careerPreference.controller.js');
const { default: adminUserController } = await import('../../src/controllers/adminUser.controller.js');

const createMockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('User Service - Layer Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('INT-01: userController.getProfile trả về thông tin job seeker', async () => {
    mockUserRepository.findJobSeekerByUserId.mockResolvedValue({
      userId: USER_ID,
      jobSeekingStatus: 'LOOKING',
      user: { email: 'doanquantuan@gmail.com', fullName: 'Đoàn Quân Tuấn', avatar: null },
    });

    const req = { user: { userId: USER_ID, role: 'JOB_SEEKER' } };
    const res = createMockRes();
    const next = jest.fn();

    await userController.getProfile(req, res, next);

    expect(mockUserRepository.findJobSeekerByUserId).toHaveBeenCalledWith(USER_ID);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: expect.any(Object) }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-02: profileController.updateInfo cập nhật thông tin cơ bản qua profileService', async () => {
    const payload = { fullName: 'Đoàn Quân Tuấn', phone: '0901234567', address: 'TP. Hồ Chí Minh' };
    mockProfileRepository.getInfo.mockResolvedValue({ userId: USER_ID });
    mockProfileRepository.updateInfo.mockResolvedValue({ userId: USER_ID, ...payload });

    const req = { user: { id: USER_ID, role: 'JOB_SEEKER' }, body: payload };
    const res = createMockRes();
    const next = jest.fn();

    await profileController.updateInfo(req, res, next);

    expect(mockProfileRepository.updateInfo).toHaveBeenCalledWith({ userId: USER_ID, data: payload });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: { userId: USER_ID, ...payload } }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-03: profileController.updateJobSeekingStatus cập nhật trạng thái tìm việc', async () => {
    mockJobSeekerRepository.findByUserId.mockResolvedValue({ userId: USER_ID, jobSeekingStatus: 'LOOKING' });
    mockJobSeekerRepository.updateStatus.mockResolvedValue({ userId: USER_ID, jobSeekingStatus: 'OPEN_TO_OFFER' });

    const req = { user: { id: USER_ID, role: 'JOB_SEEKER' }, body: { jobSeekingStatus: 'OPEN_TO_OFFER' } };
    const res = createMockRes();
    const next = jest.fn();

    await profileController.updateJobSeekingStatus(req, res, next);

    expect(mockJobSeekerRepository.updateStatus).toHaveBeenCalledWith(USER_ID, 'OPEN_TO_OFFER');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'success',
        data: { userId: USER_ID, jobSeekingStatus: 'OPEN_TO_OFFER' },
      })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-04: profileController.updateJobSeekingStatus chuyển lỗi NotFoundError sang next', async () => {
    mockJobSeekerRepository.findByUserId.mockResolvedValue(null);

    const req = { user: { id: USER_ID, role: 'JOB_SEEKER' }, body: { jobSeekingStatus: 'NOT_LOOKING' } };
    const res = createMockRes();
    const next = jest.fn();

    await profileController.updateJobSeekingStatus(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].message).toContain('Hồ sơ ứng viên không tồn tại');
  });

  test('INT-05: educationController thêm, lấy và xóa học vấn qua educationService', async () => {
    const eduPayload = { institution: 'ĐH Công nghệ Kỹ thuật TP.HCM', major: 'Công nghệ thông tin', startDate: '2019-09-01' };
    const eduRecord = { educationId: EDU_ID, userId: USER_ID, ...eduPayload };

    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockEducationRepository.create.mockResolvedValue(eduRecord);
    mockEducationRepository.findAllByUserId.mockResolvedValue([eduRecord]);
    mockEducationRepository.findById.mockResolvedValue(eduRecord);
    mockEducationRepository.delete.mockResolvedValue(eduRecord);

    const next = jest.fn();

    const addRes = createMockRes();
    await educationController.addEducation({ user: { id: USER_ID }, body: eduPayload }, addRes, next);
    expect(mockEducationRepository.create).toHaveBeenCalledWith({ ...eduPayload, userId: USER_ID });
    expect(addRes.status).toHaveBeenCalledWith(200);

    const listRes = createMockRes();
    await educationController.getAllEducations({ user: { userId: USER_ID } }, listRes, next);
    expect(listRes.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: [eduRecord] }));

    const delRes = createMockRes();
    await educationController.deleteEducation({ params: { educationId: EDU_ID } }, delRes, next);
    expect(mockEducationRepository.delete).toHaveBeenCalledWith(EDU_ID);
    expect(delRes.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-06: experienceController thêm và cập nhật kinh nghiệm làm việc', async () => {
    const expPayload = { companyName: 'FPT Software', position: 'Backend Developer', startDate: '2024-01-01' };
    const expRecord = { experienceId: EXP_ID, userId: USER_ID, ...expPayload };

    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockExperienceRepository.create.mockResolvedValue(expRecord);
    mockExperienceRepository.findById.mockResolvedValue(expRecord);
    mockExperienceRepository.update.mockResolvedValue({ ...expRecord, position: 'Senior Backend Developer' });

    const next = jest.fn();

    const addRes = createMockRes();
    await experienceController.addExperience({ user: { id: USER_ID }, body: expPayload }, addRes, next);
    expect(addRes.status).toHaveBeenCalledWith(200);

    const updateRes = createMockRes();
    await experienceController.updateExperience(
      { params: { experienceId: EXP_ID }, body: { position: 'Senior Backend Developer' } },
      updateRes,
      next
    );
    expect(mockExperienceRepository.update).toHaveBeenCalledWith(EXP_ID, { position: 'Senior Backend Developer' });
    expect(updateRes.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-07: projectController thêm và lấy danh sách dự án', async () => {
    const projPayload = { projectName: 'Job Search Platform', position: 'Backend Lead', startDate: '2024-02-01' };
    const projRecord = { projectId: PROJ_ID, userId: USER_ID, ...projPayload };

    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockProjectRepository.create.mockResolvedValue(projRecord);
    mockProjectRepository.findAllByUserId.mockResolvedValue([projRecord]);

    const next = jest.fn();

    const addRes = createMockRes();
    await projectController.addProject({ user: { id: USER_ID }, body: projPayload }, addRes, next);
    expect(addRes.status).toHaveBeenCalledWith(200);

    const listRes = createMockRes();
    await projectController.getAllProjects({ user: { userId: USER_ID } }, listRes, next);
    expect(listRes.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: [projRecord] }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-08: certificateController thêm và xóa chứng chỉ', async () => {
    const certPayload = { certificateName: 'AWS Certified Developer', issuer: 'Amazon', issueDate: '2024-03-01' };
    const certRecord = { certificateId: CERT_ID, userId: USER_ID, ...certPayload };

    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockCertificateRepository.create.mockResolvedValue(certRecord);
    mockCertificateRepository.findById.mockResolvedValue(certRecord);
    mockCertificateRepository.delete.mockResolvedValue(certRecord);

    const next = jest.fn();

    const addRes = createMockRes();
    await certificateController.addCertificate({ user: { id: USER_ID }, body: certPayload }, addRes, next);
    expect(addRes.status).toHaveBeenCalledWith(200);

    const delRes = createMockRes();
    await certificateController.deleteCertificate({ params: { certificateId: CERT_ID } }, delRes, next);
    expect(mockCertificateRepository.delete).toHaveBeenCalledWith(CERT_ID);
    expect(delRes.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-09: awardController thêm và lấy danh sách giải thưởng', async () => {
    const awardPayload = { awardName: 'Sinh viên 5 tốt', issuer: 'ĐH Công nghệ Kỹ thuật TP.HCM', awardDate: '2023-11-20' };
    const awardRecord = { awardId: AWARD_ID, userId: USER_ID, ...awardPayload };

    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockAwardRepository.create.mockResolvedValue(awardRecord);
    mockAwardRepository.findAllByUserId.mockResolvedValue([awardRecord]);

    const next = jest.fn();

    const addRes = createMockRes();
    await awardController.addAward({ user: { id: USER_ID }, body: awardPayload }, addRes, next);
    expect(addRes.status).toHaveBeenCalledWith(200);

    const listRes = createMockRes();
    await awardController.getAllAwards({ user: { userId: USER_ID } }, listRes, next);
    expect(listRes.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: [awardRecord] }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-10: skillController cập nhật và lấy danh sách kỹ năng', async () => {
    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockSkillRepository.findAllByUserId
      .mockResolvedValueOnce([{ skillId: 'sk-1', skillName: 'Node.js' }])
      .mockResolvedValueOnce([{ skillId: 'sk-2', skillName: 'ReactJS' }])
      .mockResolvedValueOnce([{ skillId: 'sk-2', skillName: 'ReactJS' }]);
    mockSkillRepository.findByName.mockResolvedValue({ skillId: 'sk-2', skillName: 'ReactJS' });
    mockSkillRepository.findByUserIdAndSkillId.mockResolvedValue(null);
    mockSkillRepository.removeProfileSkill.mockResolvedValue(true);
    mockSkillRepository.addProfileSkill.mockResolvedValue(true);

    const next = jest.fn();

    const updateRes = createMockRes();
    await skillController.updateSkills({ user: { id: USER_ID }, body: { skills: ['ReactJS'] } }, updateRes, next);
    expect(mockSkillRepository.removeProfileSkill).toHaveBeenCalledWith(USER_ID, 'sk-1');
    expect(mockSkillRepository.addProfileSkill).toHaveBeenCalledWith(USER_ID, 'sk-2');
    expect(updateRes.status).toHaveBeenCalledWith(200);

    const getRes = createMockRes();
    await skillController.getSkills({ user: { id: USER_ID } }, getRes, next);
    expect(getRes.status).toHaveBeenCalledWith(200);
    expect(getRes.json).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'success', data: [{ skillId: 'sk-2', skillName: 'ReactJS' }] })
    );
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-11: careerPreferenceController cập nhật mục tiêu nghề nghiệp', async () => {
    const prefPayload = {
      expectedSalaryMin: 20000000,
      expectedSalaryMax: 30000000,
      preferredLocation: 'TP. Hồ Chí Minh',
      careerGoal: 'Backend Engineer',
    };
    mockProfileRepository.findByUserId.mockResolvedValue({ userId: USER_ID });
    mockCareerPreferenceRepository.updateByUserId.mockResolvedValue({ userId: USER_ID, ...prefPayload });

    const res = createMockRes();
    const next = jest.fn();

    await careerPreferenceController.updateCareerPreference({ user: { id: USER_ID }, body: prefPayload }, res, next);

    expect(mockCareerPreferenceRepository.updateByUserId).toHaveBeenCalledWith(USER_ID, prefPayload);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: { userId: USER_ID, ...prefPayload } }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-12: adminUserController.getUsers lấy danh sách người dùng qua adminUserService', async () => {
    const query = { page: '1', limit: '10', role: 'JOB_SEEKER' };
    const listResult = {
      data: [{ id: USER_ID, email: 'doanquantuan@gmail.com', role: 'JOB_SEEKER', status: 'ACTIVE' }],
      pagination: { total: 1, page: 1, limit: 10 },
    };
    mockAdminUserRepository.findAllUsers.mockResolvedValue(listResult);

    const res = createMockRes();
    const next = jest.fn();

    await adminUserController.getUsers({ query }, res, next);

    expect(mockAdminUserRepository.findAllUsers).toHaveBeenCalledWith(query);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: listResult }));
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-13: adminUserController.getUserDetail trả về chi tiết hoặc chuyển NotFoundError sang next', async () => {
    const userDetail = { id: USER_ID, email: 'doanquantuan@gmail.com', role: 'JOB_SEEKER' };
    mockAdminUserRepository.findUserDetailById
      .mockResolvedValueOnce(userDetail)
      .mockResolvedValueOnce(null);

    const okRes = createMockRes();
    const okNext = jest.fn();
    await adminUserController.getUserDetail({ params: { id: USER_ID } }, okRes, okNext);
    expect(okRes.status).toHaveBeenCalledWith(200);
    expect(okRes.json).toHaveBeenCalledWith(expect.objectContaining({ status: 'success', data: userDetail }));
    expect(okNext).not.toHaveBeenCalled();

    const failRes = createMockRes();
    const failNext = jest.fn();
    await adminUserController.getUserDetail({ params: { id: 'missing-id' } }, failRes, failNext);
    expect(failNext).toHaveBeenCalledTimes(1);
    expect(failNext.mock.calls[0][0].message).toContain('Không tìm thấy người dùng');
  });

  test('INT-14: adminUserController.updateUserStatus khóa tài khoản và publish event user.status_changed', async () => {
    mockAdminUserRepository.findUserDetailById.mockResolvedValue({ id: USER_ID, role: 'JOB_SEEKER', status: 'ACTIVE' });
    mockAdminUserRepository.updateUserStatus.mockResolvedValue({
      id: USER_ID,
      status: 'BLOCKED',
      blockReason: 'Vi phạm quy định',
    });

    const req = {
      user: { id: ADMIN_ID, role: 'ADMIN' },
      params: { id: USER_ID },
      body: { status: 'BLOCKED', reason: 'Vi phạm quy định' },
    };
    const res = createMockRes();
    const next = jest.fn();

    await adminUserController.updateUserStatus(req, res, next);

    expect(mockAdminUserRepository.updateUserStatus).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({ status: 'BLOCKED', blockReason: 'Vi phạm quy định', blockedAt: expect.any(Date) })
    );
    expect(mockPublish).toHaveBeenCalledWith(
      expect.objectContaining({
        exchange: 'auth_events',
        routingKey: 'user.status_changed',
        data: expect.objectContaining({ userId: USER_ID, status: 'BLOCKED', blockReason: 'Vi phạm quy định' }),
      })
    );
    expect(res.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-15: adminUserController.updateUserStatus chặn tự khóa chính mình hoặc khóa ADMIN khác', async () => {
    const selfNext = jest.fn();
    await adminUserController.updateUserStatus(
      { user: { id: ADMIN_ID }, params: { id: ADMIN_ID }, body: { status: 'BLOCKED', reason: 'Test' } },
      createMockRes(),
      selfNext
    );
    expect(selfNext).toHaveBeenCalledTimes(1);
    expect(selfNext.mock.calls[0][0].message).toContain('không thể tự khóa');

    mockAdminUserRepository.findUserDetailById.mockResolvedValue({ id: 'other-admin', role: 'ADMIN', status: 'ACTIVE' });
    const otherAdminNext = jest.fn();
    await adminUserController.updateUserStatus(
      { user: { id: ADMIN_ID }, params: { id: 'other-admin' }, body: { status: 'BLOCKED', reason: 'Test' } },
      createMockRes(),
      otherAdminNext
    );
    expect(otherAdminNext).toHaveBeenCalledTimes(1);
    expect(otherAdminNext.mock.calls[0][0].message).toContain('Quản trị viên');
    expect(mockPublish).not.toHaveBeenCalled();
  });

  test('INT-16: adminUserController.updateUserVerification xác minh ACCOUNT và RECRUITER_COMPANY', async () => {
    mockAdminUserRepository.findUserDetailById.mockResolvedValue({
      id: USER_ID,
      role: 'RECRUITER',
      recruiter: { userId: USER_ID, isVerified: false },
    });
    mockAdminUserRepository.updateUserVerification.mockResolvedValue({ id: USER_ID, isVerified: true });
    mockAdminUserRepository.updateRecruiterVerification.mockResolvedValue({ userId: USER_ID, isVerified: true });

    const next = jest.fn();

    const accRes = createMockRes();
    await adminUserController.updateUserVerification(
      { params: { id: USER_ID }, body: { type: 'ACCOUNT', isVerified: true } },
      accRes,
      next
    );
    expect(mockAdminUserRepository.updateUserVerification).toHaveBeenCalledWith(USER_ID, true);
    expect(accRes.status).toHaveBeenCalledWith(200);

    const compRes = createMockRes();
    await adminUserController.updateUserVerification(
      { params: { id: USER_ID }, body: { type: 'RECRUITER_COMPANY', isVerified: true } },
      compRes,
      next
    );
    expect(mockAdminUserRepository.updateRecruiterVerification).toHaveBeenCalledWith(USER_ID, true);
    expect(compRes.status).toHaveBeenCalledWith(200);
    expect(next).not.toHaveBeenCalled();
  });

  test('INT-17: adminUserController.updateUserVerification báo lỗi khi user không phải nhà tuyển dụng', async () => {
    mockAdminUserRepository.findUserDetailById.mockResolvedValue({
      id: USER_ID,
      role: 'JOB_SEEKER',
      recruiter: null,
    });

    const next = jest.fn();
    await adminUserController.updateUserVerification(
      { params: { id: USER_ID }, body: { type: 'RECRUITER_COMPANY', isVerified: true } },
      createMockRes(),
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0].message).toContain('không phải là nhà tuyển dụng');
  });
});
