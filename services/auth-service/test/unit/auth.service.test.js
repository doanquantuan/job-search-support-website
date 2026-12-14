import { describe, test, expect, jest, beforeEach } from '@jest/globals';

// 1. Mock các modules bên ngoài & config trước khi dynamic import authService
jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: jest.fn().mockResolvedValue(true),
}));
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

const mockRedis = {
  get: jest.fn(),
  setex: jest.fn(),
  del: jest.fn(),
  quit: jest.fn(),
  on: jest.fn(),
};

jest.unstable_mockModule('../../src/config/redis.js', () => ({
  default: mockRedis,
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

const mockTokenService = {
  generateAccessTokens: jest.fn(),
  generateRefreshToken: jest.fn(),
  saveRefreshToken: jest.fn(),
  verifyRefreshToken: jest.fn(),
  findRefreshToken: jest.fn(),
  findRefreshTokensByUserId: jest.fn(),
  revokeRefreshToken: jest.fn(),
};

jest.unstable_mockModule('../../src/services/token.service.js', () => ({
  default: mockTokenService,
}));

const mockEmailService = {
  sendOTP: jest.fn(),
};

jest.unstable_mockModule('../../src/services/email.service.js', () => ({
  default: mockEmailService,
}));

const mockHashPassword = jest.fn();
const mockComparePassword = jest.fn();

jest.unstable_mockModule('#shared/utils/password.util.js', () => ({
  hashPassword: mockHashPassword,
  comparePassword: mockComparePassword,
}));

const mockOAuthStrategy = {
  name: 'GOOGLE',
  verifyToken: jest.fn(),
};
const mockGetOAuthStrategy = jest.fn(() => mockOAuthStrategy);

jest.unstable_mockModule('../../src/strategies/oauth/index.js', () => ({
  getOAuthStrategy: mockGetOAuthStrategy,
}));

// 2. Import module cần test sau khi unstable_mockModule đã cấu hình
const { default: authService } = await import('../../src/services/auth.service.js');
const {
  NotFoundError,
  UnauthorizedError,
  ConflictError,
  BadRequestError,
} = await import('#shared/utils/errors.util.js');

describe('AuthService - Unit Tests (Core Logic)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Method: login', () => {
    const mockValidUser = {
      id: 'user-uuid-123',
      email: 'trunghau@example.com',
      fullName: 'Trung Hau',
      passwordHash: 'hashed_password_abc',
      role: 'JOB_SEEKER',
      status: 'ACTIVE',
      isVerified: true,
    };

    test('AUTH-01: Đăng nhập thành công khi thông tin hợp lệ (Happy path)', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(mockValidUser);
      mockComparePassword.mockResolvedValue(true);
      mockTokenService.generateAccessTokens.mockReturnValue('mocked_access_token');
      mockTokenService.generateRefreshToken.mockReturnValue('mocked_refresh_token');
      mockTokenService.saveRefreshToken.mockResolvedValue(true);

      const result = await authService.login('trunghau@example.com', 'ValidPassword123');

      expect(result).toEqual({
        accessToken: 'mocked_access_token',
        refreshToken: 'mocked_refresh_token',
        user: {
          id: mockValidUser.id,
          email: mockValidUser.email,
          fullName: mockValidUser.fullName,
          role: mockValidUser.role,
        },
      });

      expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('trunghau@example.com');
      expect(mockComparePassword).toHaveBeenCalledWith('ValidPassword123', mockValidUser.passwordHash);
      expect(mockTokenService.saveRefreshToken).toHaveBeenCalledWith(mockValidUser.id, 'mocked_refresh_token');
    });

    test('AUTH-02: Ném lỗi NotFoundError khi user không tồn tại trong hệ thống', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);

      await expect(authService.login('notfound@example.com', 'Password123'))
        .rejects
        .toThrow(NotFoundError);

      expect(mockComparePassword).not.toHaveBeenCalled();
    });

    test('AUTH-03: Ném lỗi UnauthorizedError khi tài khoản bị khóa (status = BLOCKED)', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({
        ...mockValidUser,
        status: 'BLOCKED',
      });

      await expect(authService.login('trunghau@example.com', 'Password123'))
        .rejects
        .toThrow(UnauthorizedError);

      expect(mockComparePassword).not.toHaveBeenCalled();
    });

    test('AUTH-04: Ném lỗi UnauthorizedError khi tài khoản chưa được xác thực (isVerified = false)', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({
        ...mockValidUser,
        isVerified: false,
      });

      await expect(authService.login('trunghau@example.com', 'Password123'))
        .rejects
        .toThrow('Tài khoản chưa được xác thực');

      expect(mockComparePassword).not.toHaveBeenCalled();
    });

    test('AUTH-05: Ném lỗi UnauthorizedError khi nhập sai mật khẩu', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(mockValidUser);
      mockComparePassword.mockResolvedValue(false);

      await expect(authService.login('trunghau@example.com', 'WrongPassword!'))
        .rejects
        .toThrow('Tài khoản hoặc mật khẩu không đúng');

      expect(mockTokenService.generateAccessTokens).not.toHaveBeenCalled();
      expect(mockTokenService.saveRefreshToken).not.toHaveBeenCalled();
    });
  });

  describe('Method: register', () => {
    test('AUTH-06: Đăng ký thành công cho email mới (Happy path)', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockHashPassword.mockResolvedValue('new_hash_123');
      mockUserRepository.create.mockResolvedValue({
        id: 'new-user-id',
        email: 'newuser@example.com',
        fullName: 'New User',
        isVerified: false,
      });
      mockEmailService.sendOTP.mockResolvedValue(true);

      const result = await authService.register({
        email: 'newuser@example.com',
        fullName: 'New User',
        password: 'Password123',
        role: 'JOB_SEEKER',
      });

      expect(result).toEqual({
        id: 'new-user-id',
        email: 'newuser@example.com',
        fullName: 'New User',
        isVerified: false,
      });
      expect(mockEmailService.sendOTP).toHaveBeenCalledWith('verify-email', 'newuser@example.com');
    });

    test('AUTH-07: Ném ConflictError khi đăng ký với email đã được xác minh', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({
        id: 'existing-id',
        email: 'duplicate@example.com',
        isVerified: true,
      });

      await expect(
        authService.register({
          email: 'duplicate@example.com',
          fullName: 'Duplicate',
          password: 'Password123',
        })
      )
        .rejects
        .toThrow(ConflictError);

      expect(mockUserRepository.create).not.toHaveBeenCalled();
      expect(mockEmailService.sendOTP).not.toHaveBeenCalled();
    });
  });

  describe('Method: refreshAccessToken', () => {
    test('AUTH-09: Cấp accessToken mới thành công khi refreshToken hợp lệ', async () => {
      const validTokenDoc = {
        userId: 'user-123',
        isRevoked: false,
        expiresAt: new Date(Date.now() + 60000),
      };

      mockTokenService.findRefreshToken.mockResolvedValue(validTokenDoc);
      mockUserRepository.findById.mockResolvedValue({
        id: 'user-123',
        email: 'user@example.com',
        fullName: 'User Example',
        role: 'JOB_SEEKER',
      });
      mockTokenService.generateAccessTokens.mockReturnValue('new_access_token');

      const result = await authService.refreshAccessToken('valid_refresh_token');

      expect(result.accessToken).toBe('new_access_token');
      expect(mockTokenService.verifyRefreshToken).toHaveBeenCalledWith('valid_refresh_token');
    });

    test('AUTH-10: Ném UnauthorizedError khi refreshToken đã bị thu hồi (isRevoked = true)', async () => {
      mockTokenService.findRefreshToken.mockResolvedValue({
        userId: 'user-123',
        isRevoked: true,
        expiresAt: new Date(Date.now() + 60000),
      });

      await expect(authService.refreshAccessToken('revoked_token'))
        .rejects
        .toThrow('Refresh token đã bị thu hồi');
    });

    test('AUTH-10b: Ném UnauthorizedError khi refreshToken không tồn tại trong DB', async () => {
      mockTokenService.findRefreshToken.mockResolvedValue(null);

      await expect(authService.refreshAccessToken('missing_token'))
        .rejects
        .toThrow(UnauthorizedError);
    });
  });

  describe('Method: resetPassword', () => {
    test('AUTH-11: Đặt lại mật khẩu thành công và thu hồi tất cả refresh tokens', async () => {
      mockRedis.get.mockResolvedValue('user@example.com');
      mockHashPassword.mockResolvedValue('new_hashed_pwd');
      mockUserRepository.findByEmail.mockResolvedValue({
        id: 'user-123',
        email: 'user@example.com',
      });
      mockTokenService.findRefreshTokensByUserId.mockResolvedValue([
        { token: 'token-session-1' },
        { token: 'token-session-2' },
      ]);

      const result = await authService.resetPassword('valid_reset_token', 'NewSecret123');

      expect(result).toBe(true);
      expect(mockUserRepository.update).toHaveBeenCalledWith('user-123', {
        passwordHash: 'new_hashed_pwd',
      });
      expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledTimes(2);
      expect(mockRedis.del).toHaveBeenCalledWith('reset_token:valid_reset_token');
    });

    test('AUTH-12: Ném BadRequestError khi resetToken không tồn tại hoặc đã hết hạn trong Redis', async () => {
      mockRedis.get.mockResolvedValue(null);

      await expect(authService.resetPassword('expired_token', 'NewSecret123'))
        .rejects
        .toThrow(BadRequestError);

      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    test('AUTH-13: Ném NotFoundError khi không tìm thấy user theo email từ resetToken', async () => {
      mockRedis.get.mockResolvedValue('missing@example.com');
      mockHashPassword.mockResolvedValue('new_hashed_pwd');
      mockUserRepository.findByEmail.mockResolvedValue(null);

      await expect(authService.resetPassword('valid_reset_token', 'NewSecret123'))
        .rejects
        .toThrow('Người dùng không tồn tại');
    });
  });

  describe('Method: logout', () => {
    test('AUTH-14: Đăng xuất thành công và thu hồi refreshToken', async () => {
      mockTokenService.findRefreshToken.mockResolvedValue({ token: 'valid_refresh' });

      const result = await authService.logout('valid_refresh');

      expect(result).toBe(true);
      expect(mockTokenService.verifyRefreshToken).toHaveBeenCalledWith('valid_refresh');
      expect(mockTokenService.revokeRefreshToken).toHaveBeenCalledWith('valid_refresh');
    });

    test('AUTH-15: Ném UnauthorizedError khi refreshToken không tồn tại trong DB', async () => {
      mockTokenService.findRefreshToken.mockResolvedValue(null);

      await expect(authService.logout('invalid_refresh'))
        .rejects
        .toThrow(UnauthorizedError);
    });
  });

  describe('Method: forgotPassword', () => {
    test('AUTH-16: Gửi OTP quên mật khẩu thành công khi email tồn tại', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({ id: 'user-123', email: 'user@example.com' });

      const result = await authService.forgotPassword('  USER@Example.com ');

      expect(result).toBe(true);
      expect(mockUserRepository.findByEmail).toHaveBeenCalledWith('user@example.com');
      expect(mockEmailService.sendOTP).toHaveBeenCalledWith('forgot-password', 'user@example.com');
    });

    test('AUTH-17: Ném NotFoundError khi email không tồn tại', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);

      await expect(authService.forgotPassword('notfound@example.com'))
        .rejects
        .toThrow('Người dùng không tồn tại');
    });
  });

  describe('Method: oauthLogin', () => {
    const baseProfile = {
      providerUserId: 'google-uid-1',
      email: 'oauth@example.com',
      fullName: 'OAuth User',
      avatar: 'https://example.com/avatar.png',
      isEmailVerified: true,
    };

    beforeEach(() => {
      mockOAuthStrategy.name = 'GOOGLE';
      mockOAuthStrategy.verifyToken.mockResolvedValue(baseProfile);
      mockTokenService.generateAccessTokens.mockReturnValue('access_oauth');
      mockTokenService.generateRefreshToken.mockReturnValue('refresh_oauth');
    });

    test('AUTH-18: Đăng nhập thành công khi đã có liên kết OAuthAccount và User', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue({
        id: 'oa-1',
        user: {
          id: 'user-1',
          email: 'oauth@example.com',
          fullName: 'OAuth User',
          role: 'JOB_SEEKER',
          status: 'ACTIVE',
        },
      });

      const result = await authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'JOB_SEEKER' });

      expect(result.accessToken).toBe('access_oauth');
      expect(result.refreshToken).toBe('refresh_oauth');
      expect(result.user.id).toBe('user-1');
      expect(mockTokenService.saveRefreshToken).toHaveBeenCalledWith('user-1', 'refresh_oauth');
    });

    test('AUTH-19: Dọn orphan OAuthAccount, liên kết user cũ theo email và kích hoạt isVerified', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue({ id: 'oa-orphan', user: null });
      mockUserRepository.findByEmail.mockResolvedValue({
        id: 'user-existing',
        email: 'oauth@example.com',
        fullName: 'Existing User',
        role: 'JOB_SEEKER',
        status: 'ACTIVE',
        isVerified: false,
      });
      mockUserRepository.updateVerified.mockResolvedValue({
        id: 'user-existing',
        email: 'oauth@example.com',
        fullName: 'Existing User',
        role: 'JOB_SEEKER',
        status: 'ACTIVE',
        isVerified: true,
      });

      const result = await authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'JOB_SEEKER' });

      expect(mockOAuthRepository.deleteOAuthAccount).toHaveBeenCalledWith('oa-orphan');
      expect(mockOAuthRepository.linkOAuthAccount).toHaveBeenCalledWith({
        userId: 'user-existing',
        provider: 'GOOGLE',
        providerUserId: 'google-uid-1',
      });
      expect(mockUserRepository.updateVerified).toHaveBeenCalledWith('user-existing', true);
      expect(result.user.id).toBe('user-existing');
    });

    test('AUTH-20: Tạo mới User và OAuthAccount khi người dùng chưa tồn tại', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue(null);
      mockUserRepository.findByEmail.mockResolvedValue(null);
      mockOAuthRepository.createUserWithOAuth.mockResolvedValue({
        id: 'user-new',
        email: 'oauth@example.com',
        fullName: 'OAuth User',
        role: 'JOB_SEEKER',
        status: 'ACTIVE',
      });

      const result = await authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'JOB_SEEKER' });

      expect(mockOAuthRepository.createUserWithOAuth).toHaveBeenCalled();
      expect(result.user.id).toBe('user-new');
    });

    test('AUTH-21: Ném UnauthorizedError khi tài khoản OAuth bị BLOCKED', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue({
        id: 'oa-1',
        user: {
          id: 'user-blocked',
          email: 'oauth@example.com',
          role: 'JOB_SEEKER',
          status: 'BLOCKED',
        },
      });

      await expect(authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'JOB_SEEKER' }))
        .rejects
        .toThrow(UnauthorizedError);
    });

    test('AUTH-22: Ném ForbiddenError khi sai cổng đăng nhập (RECRUITER vs JOB_SEEKER)', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue({
        id: 'oa-1',
        user: {
          id: 'user-recruiter',
          email: 'oauth@example.com',
          role: 'RECRUITER',
          status: 'ACTIVE',
        },
      });

      await expect(authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'JOB_SEEKER' }))
        .rejects
        .toThrow('Cổng dành cho Nhà tuyển dụng');
    });

    test('AUTH-23: Ném ForbiddenError khi JOB_SEEKER đăng nhập cổng RECRUITER', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue({
        id: 'oa-1',
        user: {
          id: 'user-seeker',
          email: 'oauth@example.com',
          role: 'JOB_SEEKER',
          status: 'ACTIVE',
        },
      });

      await expect(authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'RECRUITER' }))
        .rejects
        .toThrow('Cổng dành cho Người tìm việc');
    });

    test('AUTH-24: Ném ForbiddenError khi role khác (ADMIN) đăng nhập sai cổng', async () => {
      mockOAuthRepository.findByProviderAndId.mockResolvedValue({
        id: 'oa-1',
        user: {
          id: 'user-admin',
          email: 'oauth@example.com',
          role: 'ADMIN',
          status: 'ACTIVE',
        },
      });

      await expect(authService.oauthLogin({ provider: 'google', token: 'id-token', role: 'JOB_SEEKER' }))
        .rejects
        .toThrow('Tài khoản không có quyền đăng nhập tại cổng này');
    });
  });
});
