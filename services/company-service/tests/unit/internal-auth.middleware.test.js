import { jest } from '@jest/globals';
import {
  authenticateInternalService,
  getInternalServiceHeaders,
} from '../../../../shared/middlewares/internal-auth.middleware.js';
import { UnauthorizedError, ForbiddenError } from '../../../../shared/utils/errors.util.js';

describe('Internal Service Auth Middleware Unit Tests', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...prevEnv };
    delete process.env.ENFORCE_INTERNAL_AUTH;
    process.env.INTERNAL_SERVICE_KEY = 'primary-secret-key-123';
    delete process.env.INTERNAL_SERVICE_KEY_NEXT;
  });

  afterAll(() => {
    process.env = prevEnv;
  });

  const makeReq = (headers = {}) => ({ headers });

  it('cho phép request khi x-internal-service-key khớp INTERNAL_SERVICE_KEY', () => {
    const req = makeReq({ 'x-internal-service-key': 'primary-secret-key-123' });
    const next = jest.fn();

    authenticateInternalService(req, {}, next);

    expect(req.isInternalService).toBe(true);
    expect(next).toHaveBeenCalledWith();
  });

  it('cho phép key dự phòng INTERNAL_SERVICE_KEY_NEXT trong quá trình xoay khóa', () => {
    process.env.INTERNAL_SERVICE_KEY_NEXT = 'next-secret-key-456';
    const req = makeReq({ 'x-internal-service-key': 'next-secret-key-456' });
    const next = jest.fn();

    authenticateInternalService(req, {}, next);

    expect(req.isInternalService).toBe(true);
    expect(next).toHaveBeenCalledWith();
  });

  it('trả UnauthorizedError (401) khi thiếu header hoặc header rỗng', () => {
    const next1 = jest.fn();
    authenticateInternalService(makeReq({}), {}, next1);
    expect(next1.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const next2 = jest.fn();
    authenticateInternalService(makeReq({ 'x-internal-service-key': '   ' }), {}, next2);
    expect(next2.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it('trả ForbiddenError (403) khi sai key hoặc khác độ dài (không throw RangeError)', () => {
    const nextWrong = jest.fn();
    authenticateInternalService(makeReq({ 'x-internal-service-key': 'wrong' }), {}, nextWrong);
    expect(nextWrong.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

    const nextSameLen = jest.fn();
    authenticateInternalService(
      makeReq({ 'x-internal-service-key': 'primary-secret-key-999' }),
      {},
      nextSameLen
    );
    expect(nextSameLen.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });

  it('từ chối toàn bộ (403) khi INTERNAL_SERVICE_KEY chưa cấu hình hoặc rỗng', () => {
    delete process.env.INTERNAL_SERVICE_KEY;
    const next = jest.fn();

    authenticateInternalService(makeReq({ 'x-internal-service-key': 'anything' }), {}, next);

    expect(next.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);
  });

  it('bỏ qua kiểm tra khi ENFORCE_INTERNAL_AUTH=false', () => {
    process.env.ENFORCE_INTERNAL_AUTH = 'false';
    const next = jest.fn();

    authenticateInternalService(makeReq({}), {}, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('getInternalServiceHeaders trả header hợp lệ khi có key và object rỗng khi thiếu', () => {
    expect(getInternalServiceHeaders()).toEqual({
      'x-internal-service-key': 'primary-secret-key-123',
    });

    delete process.env.INTERNAL_SERVICE_KEY;
    expect(getInternalServiceHeaders()).toEqual({});
  });
});
