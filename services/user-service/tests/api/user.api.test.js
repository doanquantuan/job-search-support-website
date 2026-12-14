import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_jwt_access_secret_key_123456789';

jest.unstable_mockModule('ioredis', () => ({
  Redis: class {
    on() {}
    get() {}
    setex() {}
    del() {}
    quit() {}
  },
  default: class {
    on() {}
    get() {}
    setex() {}
    del() {}
    quit() {}
  },
}));

jest.unstable_mockModule('bullmq', () => ({
  Queue: class {
    add() {}
    close() {}
  },
  Worker: class {
    on() {}
    close() {}
  },
}));

const mockUserService = {
  getProfile: jest.fn(),
};

const mockEducationService = {
  getAllEducations: jest.fn(),
};

const mockExperienceService = {
  getAllExperiences: jest.fn(),
};

jest.unstable_mockModule('../../src/services/user.service.js', () => ({
  default: mockUserService,
}));

jest.unstable_mockModule('../../src/services/education.service.js', () => ({
  default: mockEducationService,
}));

jest.unstable_mockModule('../../src/services/experience.service.js', () => ({
  default: mockExperienceService,
}));

const { default: app } = await import('../../src/app.js');

function makeToken(role, userId = 'usr_101') {
  return jwt.sign({ userId, email: `${role.toLowerCase()}@jobloria.vn`, role }, process.env.JWT_ACCESS_SECRET);
}

describe('User Service - API Tests (3 Roles: JOB_SEEKER, RECRUITER, ADMIN)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('API-ROLE-01: JOB_SEEKER lấy profile và danh sách educations/experiences', async () => {
    const token = makeToken('JOB_SEEKER', 'seeker_101');
    mockUserService.getProfile.mockResolvedValue({ role: 'JOB_SEEKER', userId: 'seeker_101' });
    mockEducationService.getAllEducations.mockResolvedValue([{ id: 'edu_1', school: 'ĐH Bách Khoa TP.HCM' }]);
    mockExperienceService.getAllExperiences.mockResolvedValue([{ id: 'exp_1', company: 'FPT Software' }]);

    const profileRes = await request(app).get('/api/v1/users/profile').set('Authorization', `Bearer ${token}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.role).toBe('JOB_SEEKER');

    const eduRes = await request(app).get('/api/v1/job-seekers/me/profile/educations').set('Authorization', `Bearer ${token}`);
    expect(eduRes.status).toBe(200);

    const expRes = await request(app).get('/api/v1/job-seekers/me/profile/experiences').set('Authorization', `Bearer ${token}`);
    expect(expRes.status).toBe(200);
  });

  test('API-ROLE-02: RECRUITER lấy profile thành công nhưng bị chặn (403) ở route của JOB_SEEKER & ADMIN', async () => {
    const token = makeToken('RECRUITER', 'rec-1');
    mockUserService.getProfile.mockResolvedValue({ role: 'RECRUITER', userId: 'rec-1' });

    const profileRes = await request(app).get('/api/v1/users/profile').set('Authorization', `Bearer ${token}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.role).toBe('RECRUITER');

    const seekerOnlyRes = await request(app).get('/api/v1/job-seekers/me/profile/educations').set('Authorization', `Bearer ${token}`);
    expect(seekerOnlyRes.status).toBe(403);

    const adminOnlyRes = await request(app).get('/api/v1/admin/users').set('Authorization', `Bearer ${token}`);
    expect(adminOnlyRes.status).toBe(403);
  });

  test('API-ROLE-03: ADMIN lấy profile thành công nhưng bị chặn (403) ở route riêng của JOB_SEEKER', async () => {
    const token = makeToken('ADMIN', 'adm-1');
    mockUserService.getProfile.mockResolvedValue({ role: 'ADMIN', userId: 'adm-1' });

    const profileRes = await request(app).get('/api/v1/users/profile').set('Authorization', `Bearer ${token}`);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.role).toBe('ADMIN');

    const seekerOnlyRes = await request(app).get('/api/v1/job-seekers/me/profile/educations').set('Authorization', `Bearer ${token}`);
    expect(seekerOnlyRes.status).toBe(403);
  });
});
