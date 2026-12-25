import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import { mockRedisAndBullMQ } from '../helpers/mockInfra.js';

mockRedisAndBullMQ(jest);

const mockAuthService = {
  register: jest.fn(),
  resendOTP: jest.fn(),
  login: jest.fn(),
  refreshAccessToken: jest.fn(),
  logout: jest.fn(),
  forgotPassword: jest.fn(),
  resetPassword: jest.fn(),
  oauthLogin: jest.fn(),
};

const mockOtpService = {
  verifyEmail: jest.fn(),
  verifyForgotPassword: jest.fn(),
};

const mockSuccessResponse = jest.fn((res, message, data, status = 200) =>
  res.status(status).json({ success: true, message, data })
);

jest.unstable_mockModule('../../src/services/auth.service.js', () => ({
  default: mockAuthService,
}));

jest.unstable_mockModule('../../src/services/otp.service.js', () => ({
  default: mockOtpService,
}));

jest.unstable_mockModule('#shared/utils/response.util.js', () => ({
  successResponse: mockSuccessResponse,
}));

const { default: authController } = await import('../../src/controllers/auth.controller.js');
const { BadRequestError, UnauthorizedError } = await import('#shared/utils/errors.util.js');

function createMockRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    cookie: jest.fn().mockReturnThis(),
    clearCookie: jest.fn().mockReturnThis(),
  };
  return res;
}

describe('AuthController Unit Tests', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    jest.clearAllMocks();
    req = { body: {}, cookies: {} };
    res = createMockRes();
    next = jest.fn();
  });

  test('verifyOTP: hỗ trợ purpose=REGISTER và purpose=RESET_PASSWORD', async () => {
    req.body = { purpose: 'REGISTER', email: 'a@b.com', otp: '123456' };
    mockOtpService.verifyEmail.mockResolvedValue({ verified: true });

    await authController.verifyOTP(req, res, next);
    expect(mockOtpService.verifyEmail).toHaveBeenCalledWith('a@b.com', '123456');
    expect(mockSuccessResponse).toHaveBeenCalledWith(res, 'Xác thực email thành công', { verified: true }, 200);

    req.body = { purpose: 'RESET_PASSWORD', email: 'a@b.com', otp: '654321' };
    mockOtpService.verifyForgotPassword.mockResolvedValue({ resetToken: 'rt' });

    await authController.verifyOTP(req, res, next);
    expect(mockOtpService.verifyForgotPassword).toHaveBeenCalledWith('a@b.com', '654321');
  });

  test('verifyOTP: gọi next khi thiếu hoặc sai type/purpose', async () => {
    req.body = { email: 'a@b.com', otp: '123456' };
    await authController.verifyOTP(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));

    next.mockClear();
    req.body = { type: 'unknown-type', email: 'a@b.com', otp: '123456' };
    await authController.verifyOTP(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  test('resendOTP: gửi lại OTP thành công và báo lỗi khi thiếu type/purpose', async () => {
    req.body = { purpose: 'REGISTER', email: 'a@b.com' };
    mockAuthService.resendOTP.mockResolvedValue(true);

    await authController.resendOTP(req, res, next);
    expect(mockAuthService.resendOTP).toHaveBeenCalledWith('verify-email', 'a@b.com');
    expect(mockSuccessResponse).toHaveBeenCalledWith(res, 'Gửi lại mã OTP thành công', true, 200);

    req.body = { email: 'a@b.com' };
    await authController.resendOTP(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  test('logout: gọi next khi không có cookie refreshToken', async () => {
    req.cookies = {};
    await authController.logout(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  test('forgotPassword & resetPassword: gọi service và trả successResponse', async () => {
    req.body = { email: 'a@b.com' };
    mockAuthService.forgotPassword.mockResolvedValue(true);
    await authController.forgotPassword(req, res, next);
    expect(mockAuthService.forgotPassword).toHaveBeenCalledWith('a@b.com');
    expect(mockSuccessResponse).toHaveBeenCalledWith(res, 'Quên mật khẩu thành công', true, 200);

    req.body = { resetToken: 'rt-1', newPassword: 'Password123!' };
    mockAuthService.resetPassword.mockResolvedValue(true);
    await authController.resetPassword(req, res, next);
    expect(mockAuthService.resetPassword).toHaveBeenCalledWith('rt-1', 'Password123!');
    expect(mockSuccessResponse).toHaveBeenCalledWith(res, 'Đặt lại mật khẩu thành công', true, 200);
  });

  test('oauthLogin: set cookie refreshToken và trả user + accessToken', async () => {
    req.body = { provider: 'GOOGLE', token: 'id-token', role: 'JOB_SEEKER' };
    mockAuthService.oauthLogin.mockResolvedValue({
      user: { id: 'u1', email: 'a@b.com' },
      accessToken: 'acc',
      refreshToken: 'ref',
    });

    await authController.oauthLogin(req, res, next);
    expect(res.cookie).toHaveBeenCalledWith('refreshToken', 'ref', expect.objectContaining({ httpOnly: true }));
    expect(mockSuccessResponse).toHaveBeenCalledWith(
      res,
      'Đăng nhập mạng xã hội thành công',
      { user: { id: 'u1', email: 'a@b.com' }, accessToken: 'acc' },
      200
    );
  });

  test('oauthLogin: chuyển lỗi sang next khi service throw', async () => {
    const err = new Error('OAuth failed');
    req.body = { provider: 'GOOGLE', token: 'bad' };
    mockAuthService.oauthLogin.mockRejectedValue(err);

    await authController.oauthLogin(req, res, next);
    expect(next).toHaveBeenCalledWith(err);
  });
});
