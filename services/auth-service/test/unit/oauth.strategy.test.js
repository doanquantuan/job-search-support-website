import { describe, test, expect, jest, beforeEach } from '@jest/globals';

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
const { default: facebookStrategy } = await import('../../src/strategies/oauth/facebook.strategy.js');
const { BadRequestError } = await import('#shared/utils/errors.util.js');

describe('OAuth Strategy Factory Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('trả về GoogleStrategy khi provider là google (không phân biệt hoa thường)', () => {
    const strategy = getOAuthStrategy(' google ');
    expect(strategy.name).toBe('GOOGLE');
    expect(typeof strategy.verifyToken).toBe('function');
  });

  test('trả về FacebookStrategy khi provider là FACEBOOK', () => {
    const strategy = getOAuthStrategy('FACEBOOK');
    expect(strategy.name).toBe('FACEBOOK');
    expect(typeof strategy.verifyToken).toBe('function');
  });

  test('ném BadRequestError khi providerName rỗng hoặc không phải string', () => {
    expect(() => getOAuthStrategy('')).toThrow(BadRequestError);
    expect(() => getOAuthStrategy(null)).toThrow(BadRequestError);
    expect(() => getOAuthStrategy(123)).toThrow(BadRequestError);
  });

  test('ném BadRequestError khi provider chưa được hỗ trợ', () => {
    expect(() => getOAuthStrategy('GITHUB')).toThrow(BadRequestError);
  });

  describe('GoogleOAuthStrategy', () => {
    beforeEach(() => {
      global.fetch = jest.fn();
    });

    test('ném BadRequestError khi token rỗng', async () => {
      await expect(googleStrategy.verifyToken('')).rejects.toThrow(BadRequestError);
    });

    test('xác thực thành công bằng Google ID Token', async () => {
      mockVerifyIdToken.mockResolvedValue({
        getPayload: () => ({
          sub: 'g-123',
          email: ' GoogleUser@Example.com ',
          name: 'Google User',
          picture: 'https://img.example.com/g.png',
          email_verified: true,
        }),
      });

      const profile = await googleStrategy.verifyToken('valid-id-token');
      expect(profile).toEqual({
        providerUserId: 'g-123',
        email: 'googleuser@example.com',
        fullName: 'Google User',
        avatar: 'https://img.example.com/g.png',
        isEmailVerified: true,
      });
    });

    test('fallback sang Google userinfo endpoint khi verifyIdToken lỗi', async () => {
      mockVerifyIdToken.mockRejectedValue(new Error('Not an ID token'));
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          sub: 'g-456',
          email: 'popup@example.com',
          email_verified: true,
        }),
      });

      const profile = await googleStrategy.verifyToken('valid-access-token');
      expect(profile.providerUserId).toBe('g-456');
      expect(profile.email).toBe('popup@example.com');
      expect(profile.fullName).toBe('popup');
    });

    test('ném BadRequestError khi cả ID Token và userinfo đều thất bại', async () => {
      mockVerifyIdToken.mockRejectedValue(new Error('Invalid'));
      global.fetch.mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => 'Unauthorized',
      });

      await expect(googleStrategy.verifyToken('bad-token')).rejects.toThrow(BadRequestError);
    });
  });

  describe('FacebookOAuthStrategy', () => {
    beforeEach(() => {
      global.fetch = jest.fn();
    });

    test('ném BadRequestError khi token rỗng', async () => {
      await expect(facebookStrategy.verifyToken('')).rejects.toThrow(BadRequestError);
    });

    test('xác thực thành công khi Facebook trả về đầy đủ thông tin', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 'fb-123',
          name: 'FB User',
          email: 'FB@Example.com',
          picture: { data: { url: 'https://img.example.com/fb.png' } },
        }),
      });

      const profile = await facebookStrategy.verifyToken('fb-token');
      expect(profile).toEqual({
        providerUserId: 'fb-123',
        email: 'fb@example.com',
        fullName: 'FB User',
        avatar: 'https://img.example.com/fb.png',
        isEmailVerified: true,
      });
    });

    test('tạo email đại diện và isEmailVerified=false khi Facebook không trả về email', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({ id: 'fb-999' }),
      });

      const profile = await facebookStrategy.verifyToken('fb-token-no-email');
      expect(profile.email).toBe('fb_fb-999@facebook.jobsearch.com');
      expect(profile.isEmailVerified).toBe(false);
    });

    test('ném BadRequestError khi Facebook Graph API trả về lỗi hoặc thiếu id', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        json: async () => ({ error: { message: 'Invalid OAuth access token' } }),
      });
      await expect(facebookStrategy.verifyToken('bad-fb')).rejects.toThrow(BadRequestError);

      global.fetch.mockResolvedValue({
        ok: true,
        json: async () => ({}),
      });
      await expect(facebookStrategy.verifyToken('no-id')).rejects.toThrow(BadRequestError);
    });
  });
});
