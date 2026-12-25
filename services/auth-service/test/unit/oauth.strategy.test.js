import { describe, test, expect, jest, beforeEach, afterEach } from '@jest/globals';

const mockVerifyIdToken = jest.fn();

jest.unstable_mockModule('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken(opts) {
      return mockVerifyIdToken(opts);
    }
  },
}));

const { getOAuthStrategy } = await import('../../src/strategies/oauth/index.js');
const { default: googleStrategy } = await import('../../src/strategies/oauth/google.strategy.js');
const { default: githubStrategy } = await import('../../src/strategies/oauth/github.strategy.js');
const { AppError, BadRequestError, UnauthorizedError } = await import('#shared/utils/errors.util.js');

describe('OAuth Strategy Factory Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('trả về GoogleStrategy khi provider là google', () => {
    const strategy = getOAuthStrategy(' google ');
    expect(strategy.name).toBe('GOOGLE');
    expect(typeof strategy.verifyToken).toBe('function');
  });

  test('trả về GitHubStrategy khi provider là GITHUB', () => {
    const strategy = getOAuthStrategy('GITHUB');
    expect(strategy.name).toBe('GITHUB');
    expect(typeof strategy.verifyToken).toBe('function');
  });

  test('ném BadRequestError khi providerName rỗng hoặc không phải string', () => {
    expect(() => getOAuthStrategy('')).toThrow(BadRequestError);
    expect(() => getOAuthStrategy(null)).toThrow(BadRequestError);
    expect(() => getOAuthStrategy(123)).toThrow(BadRequestError);
  });

  test('ném BadRequestError khi provider chưa được hỗ trợ', () => {
    expect(() => getOAuthStrategy('FACEBOOK')).toThrow(BadRequestError);
  });

  describe('GoogleOAuthStrategy', () => {
    let fetchSpy;

    beforeEach(() => {
      fetchSpy = jest.spyOn(globalThis, 'fetch');
    });

    test('ném BadRequestError khi token rỗng', async () => {
      await expect(googleStrategy.verifyToken('')).rejects.toThrow(BadRequestError);
    });

    test('xác thực thành công bằng Google ID Token', async () => {
      mockVerifyIdToken.mockResolvedValue({
        getPayload: () => ({
          sub: 'g-123',
          email: ' GoogleUser@gmail.com ',
          name: 'Google User',
          picture: 'https://img.example.com/g.png',
          email_verified: true,
        }),
      });

      const profile = await googleStrategy.verifyToken('valid-id-token');
      expect(profile).toEqual({
        providerUserId: 'g-123',
        email: 'googleuser@gmail.com',
        fullName: 'Google User',
        avatar: 'https://img.example.com/g.png',
        isEmailVerified: true,
      });
    });

    test('fallback sang Google userinfo endpoint khi verifyIdToken lỗi', async () => {
      mockVerifyIdToken.mockRejectedValue(new Error('Not an ID token'));
      fetchSpy.mockResolvedValue({
        ok: true,
        json: async () => ({
          sub: 'g-456',
          email: 'popup@gmail.com',
          email_verified: true,
        }),
      });

      const profile = await googleStrategy.verifyToken('valid-access-token');
      expect(profile.providerUserId).toBe('g-456');
      expect(profile.email).toBe('popup@gmail.com');
      expect(profile.fullName).toBe('popup');
    });

    test('ném BadRequestError khi cả ID Token và userinfo đều thất bại', async () => {
      mockVerifyIdToken.mockRejectedValue(new Error('Invalid'));
      fetchSpy.mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized',
      });

      await expect(googleStrategy.verifyToken('bad-token')).rejects.toThrow(BadRequestError);
    });
  });

  describe('GitHubOAuthStrategy', () => {
    let fetchSpy;

    beforeEach(() => {
      fetchSpy = jest.spyOn(globalThis, 'fetch');
    });

    test('xác thực thành công khi GitHub trả về đầy đủ profile và primary verified email', async () => {
      fetchSpy.mockImplementation(async (url) => ({
        ok: true,
        status: 200,
        json: async () => (url.endsWith('/user/emails')
          ? [
              { email: 'secondary@example.com', primary: false, verified: true },
              { email: ' GH@gmail.com ', primary: true, verified: true },
            ]
          : {
              id: 123,
              login: 'gh-user',
              name: 'GH User',
              avatar_url: 'https://img.example.com/gh.png',
            }),
      }));

      const profile = await githubStrategy.verifyToken('gh-token');
      expect(profile).toEqual({
        providerUserId: '123',
        email: 'gh@gmail.com',
        fullName: 'GH User',
        avatar: 'https://img.example.com/gh.png',
        isEmailVerified: true,
      });
    });

    test('dùng login khi name rỗng và chọn verified email không phải primary', async () => {
      fetchSpy.mockImplementation(async (url) => ({
        ok: true,
        status: 200,
        json: async () => (url.endsWith('/user/emails')
          ? [
              { email: 'unverified@example.com', primary: true, verified: false },
              { email: 'verified@example.com', primary: false, verified: true },
            ]
          : {
              id: 456,
              login: 'gh-fallback',
              name: '   ',
              avatar_url: null,
            }),
      }));

      const profile = await githubStrategy.verifyToken('gh-token-fallback');
      expect(profile).toEqual({
        providerUserId: '456',
        email: 'verified@example.com',
        fullName: 'gh-fallback',
        avatar: null,
        isEmailVerified: true,
      });
    });

    test('ném BadRequestError khi GitHub không có email đã xác minh hoặc thiếu id hợp lệ', async () => {
      fetchSpy.mockImplementation(async (url) => ({
        ok: true,
        status: 200,
        json: async () => (url.endsWith('/user/emails')
          ? [{ email: 'unverified@example.com', primary: true, verified: false }]
          : { id: 789, login: 'no-email' }),
      }));
      await expect(githubStrategy.verifyToken('gh-no-verified-email')).rejects.toThrow(BadRequestError);

      fetchSpy.mockImplementation(async (url) => ({
        ok: true,
        status: 200,
        json: async () => (url.endsWith('/user/emails')
          ? [{ email: 'ok@example.com', primary: true, verified: true }]
          : { login: 'no-id' }),
      }));
      await expect(githubStrategy.verifyToken('gh-no-id')).rejects.toThrow(BadRequestError);
    });

    test('ném UnauthorizedError khi GitHub trả 401/403 và AppError (503) khi lỗi mạng/5xx', async () => {
      fetchSpy.mockResolvedValue({ ok: false, status: 401 });
      await expect(githubStrategy.verifyToken('bad-gh')).rejects.toThrow(UnauthorizedError);

      fetchSpy.mockRejectedValue(new Error('network down'));
      await expect(githubStrategy.verifyToken('net-err')).rejects.toThrow(AppError);
    });
  });
});
