import { createHmac } from 'node:crypto';
import { jest } from '@jest/globals';

const redis = { eval: jest.fn(), setex: jest.fn() };
const users = { findByEmail: jest.fn(), updateVerified: jest.fn() };
const publish = jest.fn();

jest.unstable_mockModule('../../src/config/redis.js', () => ({ default: redis }));
jest.unstable_mockModule('../../src/repositories/user.repository.js', () => ({ default: users }));
jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({ publish }));

const { default: otpService } = await import('../../src/services/otp.service.js');
const { BadRequestError, NotFoundError, TooManyRequestsError } = await import('#shared/utils/errors.util.js');

const email = 'candidate@example.com';
const otp = '123456';
const otpType = 'verify-email';
const user = { id: 'user-1', email, fullName: 'Candidate', role: 'JOB_SEEKER' };

beforeEach(() => {
  jest.resetAllMocks();
});

test('stores a purpose-bound OTP digest with expiry and cooldown', async () => {
  redis.eval.mockResolvedValue(['SUCCESS']);

  const code = await otpService.generateOTP(otpType, email);
  const digest = createHmac('sha256', process.env.OTP_SECRET)
    .update(`${otpType}:${email}:${code}`)
    .digest('hex');

  expect(code).toMatch(/^\d{6}$/);
  expect(redis.eval).toHaveBeenCalledWith(
    expect.any(String), 3, `otp:lockout:${otpType}:${email}`, `otp:cooldown:${otpType}:${email}`,
    `otp:${otpType}:${email}`, digest, 300, 60,
  );
});

test.each(['LOCKOUT', 'COOLDOWN'])('honors Redis %s when generating an OTP', async (status) => {
  redis.eval.mockResolvedValue([status, 90]);

  await expect(otpService.generateOTP(otpType, email)).rejects.toBeInstanceOf(TooManyRequestsError);
});

test.each([
  ['LOCKOUT', 120, TooManyRequestsError],
  ['LOCKOUT_TRIGGERED', 5, TooManyRequestsError],
  ['EXPIRED', undefined, BadRequestError],
  ['INVALID_OTP', 1, BadRequestError],
])('handles Redis verification result %s', async (status, value, errorClass) => {
  redis.eval.mockResolvedValue([status, value]);

  await expect(otpService.verifyOTP(otpType, email, otp)).rejects.toBeInstanceOf(errorClass);
});

test('publishes user details after successful email verification', async () => {
  users.findByEmail.mockResolvedValue(user);
  users.updateVerified.mockResolvedValue({ ...user, isVerified: true });
  redis.eval.mockResolvedValue(['SUCCESS']);

  const result = await otpService.verifyEmail(email, otp);

  expect(result).toMatchObject({ id: user.id, email, isVerified: true });
  expect(users.updateVerified).toHaveBeenCalledWith(user.id, true);
  expect(publish).toHaveBeenCalledWith(expect.objectContaining({
    routingKey: 'user.verified',
    data: { userId: user.id, email, fullName: user.fullName, role: user.role },
  }));
});

test('creates a time-limited reset token only after OTP verification', async () => {
  users.findByEmail.mockResolvedValue(user);
  redis.eval.mockResolvedValue(['SUCCESS']);

  const { resetToken } = await otpService.verifyForgotPassword(email, otp);

  expect(resetToken).toMatch(/^[a-f0-9]{64}$/);
  expect(redis.eval).toHaveBeenCalledWith(
    expect.any(String), 3, `otp:lockout:forgot-password:${email}`, `otp:forgot-password:${email}`,
    `otp:attempts:forgot-password:${email}`, expect.any(String), 300, 5, 300,
  );
  expect(redis.setex).toHaveBeenCalledWith(`reset_token:${resetToken}`, 900, email);
});

test.each(['verifyEmail', 'verifyForgotPassword'])('%s rejects unknown users before validating the OTP', async (method) => {
  users.findByEmail.mockResolvedValue(null);

  await expect(otpService[method](email, otp)).rejects.toBeInstanceOf(NotFoundError);
  expect(redis.eval).not.toHaveBeenCalled();
  expect(redis.setex).not.toHaveBeenCalled();
});
