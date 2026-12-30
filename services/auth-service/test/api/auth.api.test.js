import { createHash } from 'node:crypto';
import { jest } from '@jest/globals';
import request from 'supertest';
import { mockRedisAndBullMQ } from '../helpers/mockInfra.js';

mockRedisAndBullMQ(jest);

const githubAttempts = new Map();
jest.unstable_mockModule('../../src/config/redis.js', () => ({
  default: {
    setex: jest.fn(async (key, _ttl, value) => { githubAttempts.set(key, value); }),
    getdel: jest.fn(async (key) => {
      const value = githubAttempts.get(key) ?? null;
      githubAttempts.delete(key);
      return value;
    }),
  },
}));

const mockAuthService = {
  oauthLogin: jest.fn(),
  register: jest.fn(),
  login: jest.fn(),
  refreshAccessToken: jest.fn(),
  logout: jest.fn(),
  forgotPassword: jest.fn(),
  resetPassword: jest.fn(),
  resendOTP: jest.fn(),
};

const mockOtpService = {
  verifyEmail: jest.fn(),
  verifyForgotPassword: jest.fn(),
};

jest.unstable_mockModule('../../src/services/auth.service.js', () => ({
  default: mockAuthService,
}));

jest.unstable_mockModule('../../src/services/otp.service.js', () => ({
  default: mockOtpService,
}));

const { default: app } = await import('../../src/app.js');
const {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} = await import('#shared/utils/errors.util.js');

describe('Auth Service - API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /health', () => {
    test('IT-01: Trả về trạng thái healthy của auth-service', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        status: 'healthy',
        service: 'auth-service',
      });
    });
  });

  describe('POST /api/v1/auth/register', () => {
    const validRegisterPayload = {
      email: 'candidate@gmail.com',
      fullName: 'Nguyen Van A',
      password: 'Password123!',
      role: 'JOB_SEEKER',
    };

    test('IT-02: Đăng ký thành công trả về HTTP 201', async () => {
      mockAuthService.register.mockResolvedValue({
        id: 'user-uuid-1',
        email: 'candidate@gmail.com',
        fullName: 'Nguyen Van A',
        isVerified: false,
      });

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(validRegisterPayload);

      expect(response.status).toBe(201);
      expect(response.body.status).toBe('success');
      expect(response.body.data).toEqual({
        id: 'user-uuid-1',
        email: 'candidate@gmail.com',
        fullName: 'Nguyen Van A',
        isVerified: false,
      });
      expect(mockAuthService.register).toHaveBeenCalledWith({
        email: 'candidate@gmail.com',
        fullName: 'Nguyen Van A',
        password: 'Password123!',
        role: 'JOB_SEEKER',
      });
    });

    test('IT-03: Trả về 400 nếu dữ liệu đầu vào không hợp lệ', async () => {
      const invalidPayload = {
        email: 'candidate@gmail.com',
        fullName: 'Nguyen Van A',
        password: '123',
      };

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(invalidPayload);

      expect(response.status).toBe(400);
      expect(response.body.status).toBe('error');
      expect(mockAuthService.register).not.toHaveBeenCalled();
    });

    test('IT-04: Trả về 409 Conflict nếu email đã tồn tại', async () => {
      mockAuthService.register.mockRejectedValue(new ConflictError('Email này đã được đăng ký'));

      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(validRegisterPayload);

      expect(response.status).toBe(409);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Email này đã được đăng ký');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    const validLoginPayload = {
      email: 'candidate@gmail.com',
      password: 'Password123!',
    };

    test('IT-05: Đăng nhập thành công trả về 200, access token trong body và refreshToken trong cookie', async () => {
      mockAuthService.login.mockResolvedValue({
        user: {
          id: 'user-uuid-1',
          email: 'candidate@gmail.com',
          fullName: 'Nguyen Van A',
          role: 'JOB_SEEKER',
        },
        accessToken: 'access_token_jwt_123',
        refreshToken: 'refresh_token_jwt_456',
      });

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(validLoginPayload);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.accessToken).toBe('access_token_jwt_123');
      expect(response.body.data.user.email).toBe('candidate@gmail.com');

      const cookies = response.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toContain('refreshToken=refresh_token_jwt_456');
      expect(cookies[0]).toContain('HttpOnly');
      expect(cookies[0]).toContain('Max-Age=604800');
    });

    test('IT-05b: Gắn hoặc bỏ cờ Secure cho cookie refreshToken theo X-Forwarded-Proto', async () => {
      const prevNodeEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      mockAuthService.login.mockResolvedValue({
        user: { id: 'user-uuid-1', email: 'candidate@gmail.com', fullName: 'Nguyen Van A', role: 'JOB_SEEKER' },
        accessToken: 'access_token_jwt_123',
        refreshToken: 'refresh_token_jwt_456',
      });
      try {
        const httpsRes = await request(app)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-Proto', 'https')
          .send(validLoginPayload);
        expect(httpsRes.status).toBe(200);
        expect(httpsRes.headers['set-cookie'][0]).toMatch(/; Secure(?:;|$)/);

        const httpRes = await request(app)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-Proto', 'http')
          .send(validLoginPayload);
        expect(httpRes.status).toBe(200);
        expect(httpRes.headers['set-cookie'][0]).not.toMatch(/; Secure(?:;|$)/);
      } finally {
        process.env.NODE_ENV = prevNodeEnv;
      }
    });

    test('IT-06: Trả về 401 Unauthorized khi sai thông tin đăng nhập', async () => {
      mockAuthService.login.mockRejectedValue(new UnauthorizedError('Mật khẩu không đúng'));

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(validLoginPayload);

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Mật khẩu không đúng');
    });

    test('IT-07: Trả về 404 NotFound nếu user không tồn tại', async () => {
      mockAuthService.login.mockRejectedValue(new NotFoundError('Người dùng không tồn tại'));

      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@gmail.com',
          password: 'Password123!',
        });

      expect(response.status).toBe(404);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toBe('Người dùng không tồn tại');
    });
  });

  describe('POST /api/v1/auth/refresh', () => {
    test('IT-08: Cấp mới access token thành công khi gửi kèm refreshToken cookie', async () => {
      mockAuthService.refreshAccessToken.mockResolvedValue({
        accessToken: 'new_access_token_789',
        user: {
          id: 'user-uuid-1',
          email: 'candidate@gmail.com',
        },
      });

      const response = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', ['refreshToken=valid_mock_refresh_token']);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(response.body.data.accessToken).toBe('new_access_token_789');
      expect(mockAuthService.refreshAccessToken).toHaveBeenCalledWith('valid_mock_refresh_token');
    });

    test('IT-09: Trả về 401 nếu request không có cookie refreshToken', async () => {
      const response = await request(app).post('/api/v1/auth/refresh');

      expect(response.status).toBe(401);
      expect(response.body.status).toBe('error');
      expect(response.body.message).toContain('Refresh token không tìm thấy');
      expect(mockAuthService.refreshAccessToken).not.toHaveBeenCalled();
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    test('IT-10: Đăng xuất thành công và xóa cookie refreshToken', async () => {
      mockAuthService.logout.mockResolvedValue(true);

      const response = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', ['refreshToken=token_to_logout']);

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockAuthService.logout).toHaveBeenCalledWith('token_to_logout');

      const cookies = response.headers['set-cookie'];
      expect(cookies[0]).toMatch(/refreshToken=;/);
    });
  });

  describe('POST /api/v1/auth/verify-otp', () => {
    test('IT-11: Xác thực OTP thành công với type=verify-email', async () => {
      mockOtpService.verifyEmail.mockResolvedValue({
        id: 'user-uuid-1',
        email: 'candidate@gmail.com',
        isVerified: true,
      });

      const response = await request(app)
        .post('/api/v1/auth/verify-otp')
        .send({
          type: 'verify-email',
          email: 'candidate@gmail.com',
          otp: '123456',
        });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('success');
      expect(mockOtpService.verifyEmail).toHaveBeenCalledWith('candidate@gmail.com', '123456');
    });
  });
});


describe('GitHub OAuth routes', () => {
  const savedEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...savedEnv,
      GITHUB_OAUTH_CLIENT_ID: 'test-client-id',
      GITHUB_OAUTH_CLIENT_SECRET: 'test-client-secret',
      GITHUB_OAUTH_CALLBACK_URL: 'http://localhost:3000/auth/github/callback',
    };
    githubAttempts.clear();
    mockAuthService.oauthLogin.mockReset();
  });

  afterEach(() => {
    process.env = savedEnv;
    jest.restoreAllMocks();
  });

  test('exposes availability and disables GitHub without server credentials', async () => {
    const enabled = await request(app).get('/api/v1/auth/oauth/providers').expect(200);
    expect(enabled.body.data).toEqual({ github: true, githubOrigin: 'http://localhost:3000' });
    delete process.env.GITHUB_OAUTH_CLIENT_SECRET;
    const disabled = await request(app).get('/api/v1/auth/oauth/providers').expect(200);
    expect(disabled.body.data).toEqual({ github: false, githubOrigin: null });
    await request(app).post('/api/v1/auth/oauth/github/start').send({}).expect(503);
  });

  test('requires the configured callback origin and uses Secure state cookies on HTTPS', async () => {
    process.env.GITHUB_OAUTH_CALLBACK_URL = 'https://jobloria.click/auth/github/callback';
    const start = '/api/v1/auth/oauth/github/start';
    await request(app).post(start).send({ origin: 'http://localhost:3000' }).expect(400);
    expect(githubAttempts.size).toBe(0);
    const started = await request(app).post(start).send({ origin: 'https://jobloria.click' }).expect(200);
    expect(started.headers['set-cookie'][0]).toMatch(/; Secure(?:;|$)/);
  });

  test('exchanges a code once with PKCE, binds the browser and preserves the requested role', async () => {
    const fetchToken = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: 'simulated-provider-token' }),
    });
    mockAuthService.oauthLogin.mockResolvedValue({
      user: { id: 'recruiter-id', role: 'RECRUITER' },
      accessToken: 'app-access',
      refreshToken: 'app-refresh',
    });
    const started = await request(app).post('/api/v1/auth/oauth/github/start').send({ role: 'RECRUITER' }).expect(200);
    const authorization = new URL(started.body.data.authorizationUrl);
    const state = authorization.searchParams.get('state');
    const cookie = started.headers['set-cookie'][0].split(';')[0];
    expect(started.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    expect(authorization.origin).toBe('https://github.com');
    expect(authorization.searchParams.get('scope')).toBe('read:user user:email');

    const complete = '/api/v1/auth/oauth/github/complete';
    const payload = { code: 'test-code', state, role: 'JOB_SEEKER' };
    await request(app).post(complete).send(payload).expect(401);
    expect(fetchToken).not.toHaveBeenCalled();

    const other = await request(app).post('/api/v1/auth/oauth/github/start').send({ role: 'JOB_SEEKER' }).expect(200);
    const otherCookie = other.headers['set-cookie'][0].split(';')[0];
    expect(otherCookie.split('=')[0]).not.toBe(cookie.split('=')[0]);

    const result = await request(app).post(complete).set('Cookie', cookie + '; ' + otherCookie).send(payload).expect(200);
    expect(result.body.data).toEqual({ user: { id: 'recruiter-id', role: 'RECRUITER' }, accessToken: 'app-access' });
    expect(result.headers['set-cookie']).toEqual(expect.arrayContaining([expect.stringContaining('refreshToken=app-refresh')]));
    const tokenRequest = fetchToken.mock.calls[0][1].body;
    expect(tokenRequest.get('redirect_uri')).toBe(authorization.searchParams.get('redirect_uri'));
    expect(createHash('sha256').update(tokenRequest.get('code_verifier')).digest('base64url'))
      .toBe(authorization.searchParams.get('code_challenge'));
    expect(mockAuthService.oauthLogin).toHaveBeenCalledWith({
      provider: 'GITHUB', token: 'simulated-provider-token', role: 'RECRUITER',
    });

    await request(app).post(complete).set('Cookie', cookie).send(payload).expect(401);
    expect(fetchToken).toHaveBeenCalledTimes(1);
  });

  test.each(['GITHUB', 'FACEBOOK'])('rejects direct provider tokens for %s', async (provider) => {
    await request(app).post('/api/v1/auth/oauth').send({ provider, token: 'token' }).expect(400);
    expect(mockAuthService.oauthLogin).not.toHaveBeenCalled();
  });
});
