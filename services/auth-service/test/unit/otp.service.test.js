import { randomBytes } from 'node:crypto';
import { describe, test, expect, jest, beforeEach } from '@jest/globals';

process.env.OTP_SECRET = process.env.OTP_SECRET || randomBytes(32).toString('hex');

const mockRedis = {
  eval: jest.fn(),
  setex: jest.fn(),
};

const mockUserRepository = {
  findByEmail: jest.fn(),
  updateVerified: jest.fn(),
};

const mockPublish = jest.fn().mockResolvedValue(true);

jest.unstable_mockModule('../../src/config/redis.js', () => ({
  default: mockRedis,
}));

jest.unstable_mockModule('../../src/repositories/user.repository.js', () => ({
  default: mockUserRepository,
}));

jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({
  publish: mockPublish,
}));

const { default: otpService } = await import('../../src/services/otp.service.js');
const { BadRequestError, NotFoundError, TooManyRequestsError } = await import('#shared/utils/errors.util.js');

describe('OTPService Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('generateOTP', () => {
    test('trả về mã OTP 6 chữ số khi Redis trả về OK', async () => {
      mockRedis.eval.mockResolvedValue(['OK', 0]);

      const otp = await otpService.generateOTP('verify-email', 'user@gmail.com');

      expect(otp).toMatch(/^\d{6}$/);
      expect(mockRedis.eval).toHaveBeenCalledTimes(1);
    });

    test('ném TooManyRequestsError khi đang LOCKOUT hoặc COOLDOWN', async () => {
      mockRedis.eval.mockResolvedValue(['LOCKOUT', 120]);
      await expect(otpService.generateOTP('verify-email', 'user@gmail.com'))
        .rejects.toThrow(TooManyRequestsError);

      mockRedis.eval.mockResolvedValue(['COOLDOWN', 45]);
      await expect(otpService.generateOTP('verify-email', 'user@gmail.com'))
        .rejects.toThrow(TooManyRequestsError);
    });
  });

  describe('verifyOTP', () => {
    test('trả về true khi OTP hợp lệ', async () => {
      mockRedis.eval.mockResolvedValue(['OK', 0]);
      const result = await otpService.verifyOTP('verify-email', 'user@gmail.com', '123456');
      expect(result).toBe(true);
    });

    test('ném lỗi tương ứng cho LOCKOUT, EXPIRED, LOCKOUT_TRIGGERED, INVALID_OTP', async () => {
      mockRedis.eval.mockResolvedValue(['LOCKOUT', 180]);
      await expect(otpService.verifyOTP('verify-email', 'user@gmail.com', '123456'))
        .rejects.toThrow(TooManyRequestsError);

      mockRedis.eval.mockResolvedValue(['EXPIRED', 0]);
      await expect(otpService.verifyOTP('verify-email', 'user@gmail.com', '123456'))
        .rejects.toThrow(BadRequestError);

      mockRedis.eval.mockResolvedValue(['LOCKOUT_TRIGGERED', 5]);
      await expect(otpService.verifyOTP('verify-email', 'user@gmail.com', '123456'))
        .rejects.toThrow(TooManyRequestsError);

      mockRedis.eval.mockResolvedValue(['INVALID_OTP', 2]);
      await expect(otpService.verifyOTP('verify-email', 'user@gmail.com', '123456'))
        .rejects.toThrow('Bạn còn 3 lần thử');
    });
  });

  describe('verifyEmail', () => {
    test('xác thực email thành công và publish user.verified', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({ id: 'u1', email: 'u@gmail.com' });
      mockRedis.eval.mockResolvedValue(['OK', 0]);
      mockUserRepository.updateVerified.mockResolvedValue({
        id: 'u1',
        email: 'u@gmail.com',
        fullName: 'User One',
        role: 'JOB_SEEKER',
        isVerified: true,
      });

      const result = await otpService.verifyEmail('u@gmail.com', '123456');

      expect(result.isVerified).toBe(true);
      expect(mockPublish).toHaveBeenCalledWith(expect.objectContaining({ routingKey: 'user.verified' }));
    });

    test('ném NotFoundError khi không tìm thấy user', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);
      await expect(otpService.verifyEmail('missing@gmail.com', '123456'))
        .rejects.toThrow(NotFoundError);
    });

    test('rollback isVerified=false nếu publish RabbitMQ thất bại', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({ id: 'u1', email: 'u@gmail.com' });
      mockRedis.eval.mockResolvedValue(['OK', 0]);
      mockUserRepository.updateVerified.mockResolvedValue({
        id: 'u1',
        email: 'u@gmail.com',
        fullName: 'User One',
        role: 'JOB_SEEKER',
        isVerified: true,
      });
      mockPublish.mockRejectedValueOnce(new Error('RabbitMQ down'));

      await otpService.verifyEmail('u@gmail.com', '123456');

      expect(mockUserRepository.updateVerified).toHaveBeenCalledWith('u1', false);
    });
  });

  describe('verifyForgotPassword', () => {
    test('trả về resetToken và lưu vào Redis khi OTP hợp lệ', async () => {
      mockUserRepository.findByEmail.mockResolvedValue({ id: 'u1', email: 'u@gmail.com' });
      mockRedis.eval.mockResolvedValue(['OK', 0]);

      const result = await otpService.verifyForgotPassword('u@gmail.com', '123456');

      expect(result.resetToken).toHaveLength(64);
      expect(mockRedis.setex).toHaveBeenCalledWith(
        `reset_token:${result.resetToken}`,
        900,
        'u@gmail.com'
      );
    });

    test('ném NotFoundError khi không tìm thấy user', async () => {
      mockUserRepository.findByEmail.mockResolvedValue(null);
      await expect(otpService.verifyForgotPassword('missing@gmail.com', '123456'))
        .rejects.toThrow(NotFoundError);
    });
  });
});
