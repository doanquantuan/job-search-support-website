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

const { default: app } = await import('../../src/app.js');

describe('User Service - Layer Integration Tests (Route -> Middleware -> Controller -> Service)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('INT-01: GET /health trả về trạng thái healthy', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'healthy' });
  });

  test('INT-02: GET /api/v1/admin/users đi qua auth + role middleware (401 khi thiếu token, 403 khi sai role)', async () => {
    const noTokenRes = await request(app).get('/api/v1/admin/users');
    expect(noTokenRes.status).toBe(401);

    const seekerToken = jwt.sign(
      { id: 'seeker_201', email: 'nguyenvana@gmail.com', role: 'JOB_SEEKER' },
      process.env.JWT_ACCESS_SECRET
    );

    const forbiddenRes = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(forbiddenRes.status).toBe(403);
  });

  test('INT-03: GET /api/v1/users/profile đi qua auth middleware -> userController -> userService -> userRepository', async () => {
    const noTokenRes = await request(app).get('/api/v1/users/profile');
    expect(noTokenRes.status).toBe(401);

    const seekerToken = jwt.sign(
      { userId: 'seeker_201', email: 'nguyenvana@gmail.com', role: 'JOB_SEEKER' },
      process.env.JWT_ACCESS_SECRET
    );

    mockUserRepository.findJobSeekerByUserId.mockResolvedValue({
      id: 'js_201',
      userId: 'seeker_201',
      user: { email: 'nguyenvana@gmail.com', avatar: null },
    });

    const res = await request(app)
      .get('/api/v1/users/profile')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.status).toBe(200);
    expect(mockUserRepository.findJobSeekerByUserId).toHaveBeenCalledWith('seeker_201');
  });

  test('INT-04: GET /api/v1/job-seekers/educations đi qua auth -> controller -> educationService -> repository', async () => {
    const seekerToken = jwt.sign(
      { userId: 'seeker_201', email: 'nguyenvana@gmail.com', role: 'JOB_SEEKER' },
      process.env.JWT_ACCESS_SECRET
    );

    mockProfileRepository.findByUserId.mockResolvedValue({ id: 'prof_201', userId: 'seeker_201' });
    mockEducationRepository.findAllByUserId.mockResolvedValue([{ id: 'edu_201', school: 'ĐH Bách Khoa TP.HCM' }]);

    const res = await request(app)
      .get('/api/v1/job-seekers/me/profile/educations')
      .set('Authorization', `Bearer ${seekerToken}`);

    expect(res.status).toBe(200);
    expect(mockEducationRepository.findAllByUserId).toHaveBeenCalledWith('seeker_201');
  });
});
