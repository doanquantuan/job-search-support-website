import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import request from 'supertest';

process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';

// Integration test: kết nối thật app -> routes -> validate.middleware -> auth.controller -> auth.service -> token.service
// Chỉ mock hạ tầng bên ngoài (Redis, BullMQ, RabbitMQ, Repositories, EmailService)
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

jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: jest.fn().mockResolvedValue(true),
}));

const mockUserRepository = {
  findByEmail: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  updateVerified: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/user.repository.js', () => ({
  default: mockUserRepository,
}));

const mockOAuthRepository = {
  findByProviderAndId: jest.fn(),
  createOAuthAccount: jest.fn(),
  linkOAuthAccount: jest.fn(),
  deleteOAuthAccount: jest.fn(),
  createUserWithOAuth: jest.fn(),
};

jest.unstable_mockModule('../../src/repositories/oauth.repository.js', () => ({
  default: mockOAuthRepository,
}));

const mockEmailService = {
  sendOTP: jest.fn().mockResolvedValue(true),
};

jest.unstable_mockModule('../../src/services/email.service.js', () => ({
  default: mockEmailService,
}));

const mockTokenService = {
  generateAccessTokens: jest.fn(() => 'int-access-token'),
  generateRefreshToken: jest.fn(() => 'int-refresh-token'),
  saveRefreshToken: jest.fn().mockResolvedValue({ id: 'tok-1' }),
  verifyRefreshToken: jest.fn(() => ({ id: 'user-int-2' })),
  findRefreshToken: jest.fn(),
  findRefreshTokensByUserId: jest.fn().mockResolvedValue([]),
  revokeRefreshToken: jest.fn().mockResolvedValue(true),
};

jest.unstable_mockModule('../../src/services/token.service.js', () => ({
  default: mockTokenService,
}));

const { default: app } = await import('../../src/app.js');
const { hashPassword } = await import('#shared/utils/password.util.js');

describe('Auth Service - Layer Integration Tests (Route -> Middleware -> Controller -> Service -> Token)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('INT-01: Đăng ký tài khoản mới đi qua validate -> controller -> authService -> repository -> emailService', async () => {
    mockUserRepository.findByEmail.mockResolvedValue(null);
    mockUserRepository.create.mockResolvedValue({
      id: 'user-int-1',
      email: 'int.user@example.com',
      fullName: 'Integration User',
      role: 'JOB_SEEKER',
      isVerified: false,
    });

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: 'int.user@example.com',
        fullName: 'Integration User',
        password: 'Password123!',
        role: 'JOB_SEEKER',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe('int.user@example.com');
    expect(mockUserRepository.create).toHaveBeenCalledTimes(1);
    expect(mockEmailService.sendOTP).toHaveBeenCalledWith('verify-email', 'int.user@example.com');
  });

  test('INT-02: Đăng nhập -> cấp JWT thật -> refresh-token -> logout thu hồi token', async () => {
    const passwordHash = await hashPassword('Password123!');
    const userRecord = {
      id: 'user-int-2',
      email: 'login.int@example.com',
      fullName: 'Login Int',
      passwordHash,
      role: 'JOB_SEEKER',
      isVerified: true,
      status: 'ACTIVE',
    };

    mockUserRepository.findByEmail.mockResolvedValue(userRecord);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'login.int@example.com',
        password: 'Password123!',
      });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.accessToken).toBeTruthy();

    const cookies = loginRes.headers['set-cookie'];
    expect(cookies).toBeDefined();
    const refreshCookie = cookies.find((c) => c.startsWith('refreshToken='));
    expect(refreshCookie).toBeDefined();

    // Tiếp tục gọi refresh-token bằng cookie vừa nhận
    mockTokenService.findRefreshToken.mockResolvedValue({
      userId: 'user-int-2',
      isRevoked: false,
      expiresAt: new Date(Date.now() + 60000),
    });
    mockUserRepository.findById.mockResolvedValue(userRecord);

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [refreshCookie]);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    // Tiếp tục gọi logout bằng cookie vừa nhận
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [refreshCookie]);

    expect(logoutRes.status).toBe(200);
    expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledTimes(1);
  });
});
