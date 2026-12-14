import { describe, test, expect, jest, beforeEach } from '@jest/globals';
import {
  validateRegister,
  validateLogin,
  validateVerifyOTP,
  validateResendOTP,
  validateOAuth,
} from '../../src/middlewares/validate.middleware.js';
import { BadRequestError } from '#shared/utils/errors.util.js';

describe('Validate Middleware Unit Tests', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = { body: {} };
    res = {};
    next = jest.fn();
  });

  test('validateRegister: báo lỗi khi thiếu email, sai định dạng, thiếu fullName hoặc password yếu', () => {
    req.body = { email: 'invalid-email', fullName: 'A', password: '123' };
    validateRegister(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));

    next.mockClear();
    req.body = { email: 'test@example.com', fullName: 'Nguyen Van A', password: 'Password123!', role: 'ADMIN' };
    validateRegister(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  test('validateLogin: báo lỗi khi thiếu email hoặc password', () => {
    req.body = { email: '', password: '123' };
    validateLogin(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));

    next.mockClear();
    req.body = { email: 'test@example.com', password: '' };
    validateLogin(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  test('validateVerifyOTP: báo lỗi khi thiếu otp hoặc sai định dạng', () => {
    req.body = { email: 'test@example.com', otp: '12', type: 'verify-email' };
    validateVerifyOTP(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  test('validateResendOTP: hợp lệ khi có email và type/purpose đúng', () => {
    req.body = { email: 'test@example.com', type: 'verify-email' };
    validateResendOTP(req, res, next);
    expect(next).toHaveBeenCalledWith();
  });

  test('validateResendOTP: báo lỗi khi thiếu email hoặc sai type/purpose', () => {
    req.body = { email: 'bad', type: 'verify-email' };
    validateResendOTP(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));

    next.mockClear();
    req.body = { email: 'test@example.com', purpose: 'INVALID' };
    validateResendOTP(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });

  test('validateOAuth: hợp lệ và báo lỗi khi thiếu provider, token hoặc sai role', () => {
    req.body = { provider: 'GOOGLE', token: 'tok', role: 'JOB_SEEKER' };
    validateOAuth(req, res, next);
    expect(next).toHaveBeenCalledWith();

    next.mockClear();
    req.body = { token: 'tok' };
    validateOAuth(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));

    next.mockClear();
    req.body = { provider: 'GOOGLE' };
    validateOAuth(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));

    next.mockClear();
    req.body = { provider: 'GOOGLE', token: 'tok', role: 'ADMIN' };
    validateOAuth(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(BadRequestError));
  });
});
