import { describe, it, expect, jest } from '@jest/globals';
import jwt from 'jsonwebtoken';
import config from '../../src/config/env.config.js';
import { authenticateToken, authorizeRole } from '../../src/middlewares/auth.middleware.js';
import { authenticateSystem } from '../../src/middlewares/internal-auth.middleware.js';
import socketAuthMiddleware from '../../src/sockets/socket.middleware.js';
import {
  getNotificationsQuerySchema,
  createSystemNotificationSchema,
} from '../../src/validators/notification.validator.js';
import {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
} from '../../src/utils/errors.util.js';
import { successResponse, errorResponse } from '../../src/utils/response.util.js';
import errorHandler from '../../src/middlewares/error.middleware.js';

describe('Notification Auth & Internal Middleware Unit Tests', () => {
  const secret = config.JWT.ACCESS_SECRET || 'fallback-test-secret';

  it('authenticateToken giải mã JWT hợp lệ và gán req.user', () => {
    const token = jwt.sign({ id: 'u-1', role: 'JOB_SEEKER' }, secret, { expiresIn: '1h' });
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = jest.fn();

    authenticateToken(req, {}, next);

    expect(req.user).toMatchObject({ id: 'u-1', userId: 'u-1', role: 'JOB_SEEKER' });
    expect(next).toHaveBeenCalledWith();
  });

  it('authenticateToken trả UnauthorizedError khi thiếu token, sai chữ ký hoặc hết hạn', () => {
    const nextMissing = jest.fn();
    authenticateToken({ headers: {} }, {}, nextMissing);
    expect(nextMissing.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const badToken = jwt.sign({ id: 'u-1' }, 'wrong-secret');
    const nextInvalid = jest.fn();
    authenticateToken({ headers: { authorization: `Bearer ${badToken}` } }, {}, nextInvalid);
    expect(nextInvalid.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const expiredToken = jwt.sign({ id: 'u-1' }, secret, { expiresIn: -10 });
    const nextExpired = jest.fn();
    authenticateToken({ headers: { authorization: `Bearer ${expiredToken}` } }, {}, nextExpired);
    expect(nextExpired.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it('authorizeRole chặn role không hợp lệ bằng ForbiddenError', () => {
    const mw = authorizeRole(['ADMIN']);
    const nextDenied = jest.fn();
    mw({ user: { role: 'JOB_SEEKER' } }, {}, nextDenied);
    expect(nextDenied.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

    const nextAllowed = jest.fn();
    mw({ user: { role: 'ADMIN' } }, {}, nextAllowed);
    expect(nextAllowed).toHaveBeenCalledWith();
  });

  it('authenticateSystem chấp nhận x-internal-service-key hoặc ADMIN JWT và chặn user thường', () => {
    const prevKey = config.INTERNAL_SERVICE_KEY;
    config.INTERNAL_SERVICE_KEY = 'notif-internal-key';

    const reqInternal = { headers: { 'x-internal-service-key': 'notif-internal-key' } };
    const nextInternal = jest.fn();
    authenticateSystem(reqInternal, {}, nextInternal);
    expect(reqInternal.isInternalService).toBe(true);
    expect(nextInternal).toHaveBeenCalledWith();

    const adminToken = jwt.sign({ id: 'admin-1', role: 'ADMIN' }, secret);
    const nextAdmin = jest.fn();
    authenticateSystem({ headers: { authorization: `Bearer ${adminToken}` } }, {}, nextAdmin);
    expect(nextAdmin).toHaveBeenCalledWith();

    const seekerToken = jwt.sign({ id: 'u-1', role: 'JOB_SEEKER' }, secret);
    const nextSeeker = jest.fn();
    authenticateSystem({ headers: { authorization: `Bearer ${seekerToken}` } }, {}, nextSeeker);
    expect(nextSeeker.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

    const nextWrongKey = jest.fn();
    authenticateSystem({ headers: { 'x-internal-service-key': 'wrong' } }, {}, nextWrongKey);
    expect(nextWrongKey.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    config.INTERNAL_SERVICE_KEY = prevKey;
  });

  it('authenticateToken & authenticateSystem hỗ trợ test header, hết hạn và lỗi token', () => {
    const reqTest = { headers: { 'x-test-user-id': 'test-u1' } };
    const nextTest = jest.fn();
    authenticateToken(reqTest, {}, nextTest);
    expect(reqTest.user).toEqual({
      id: 'test-u1',
      role: 'JOB_SEEKER',
      email: 'test-user@example.com',
    });

    const reqTestRole = {
      headers: {
        'x-test-user-id': 'test-u2',
        'x-test-user-role': 'RECRUITER',
        'x-test-user-email': 'r@test.vn',
      },
    };
    authenticateToken(reqTestRole, {}, jest.fn());
    expect(reqTestRole.user.role).toBe('RECRUITER');

    const tokenWithUserIdOnly = jwt.sign({ userId: 'u-only', role: 'JOB_SEEKER' }, secret);
    const reqUserId = { headers: { authorization: `Bearer ${tokenWithUserIdOnly}` } };
    authenticateToken(reqUserId, {}, jest.fn());
    expect(reqUserId.user.id).toBe('u-only');

    const nextNoUser = jest.fn();
    authorizeRole(['ADMIN'])({}, {}, nextNoUser);
    expect(nextNoUser.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const nextAnyRole = jest.fn();
    authorizeRole()({ user: { role: 'JOB_SEEKER' } }, {}, nextAnyRole);
    expect(nextAnyRole).toHaveBeenCalledWith();

    const reqSysAdminTest = { headers: { 'x-test-user-id': 'admin-t', 'x-test-user-role': 'ADMIN' } };
    const nextSysAdmin = jest.fn();
    authenticateSystem(reqSysAdminTest, {}, nextSysAdmin);
    expect(reqSysAdminTest.user.email).toBe('admin@example.com');
    expect(nextSysAdmin).toHaveBeenCalledWith();

    const nextSysNonAdmin = jest.fn();
    authenticateSystem(
      { headers: { 'x-test-user-id': 'u-t', 'x-test-user-role': 'JOB_SEEKER' } },
      {},
      nextSysNonAdmin
    );
    expect(nextSysNonAdmin.mock.calls[0][0]).toBeInstanceOf(ForbiddenError);

    const expiredToken = jwt.sign({ id: 'admin-1', role: 'ADMIN' }, secret, { expiresIn: -5 });
    const nextSysExpired = jest.fn();
    authenticateSystem({ headers: { authorization: `Bearer ${expiredToken}` } }, {}, nextSysExpired);
    expect(nextSysExpired.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);

    const badToken = jwt.sign({ id: 'admin-1', role: 'ADMIN' }, 'wrong-secret');
    const nextSysBad = jest.fn();
    authenticateSystem({ headers: { authorization: `Bearer ${badToken}` } }, {}, nextSysBad);
    expect(nextSysBad.mock.calls[0][0]).toBeInstanceOf(UnauthorizedError);
  });

  it('socketAuthMiddleware hỗ trợ testUserId, Bearer header, token thô và từ chối token sai', () => {
    const sockTest = { handshake: { auth: { testUserId: 'sock-1' } } };
    const next1 = jest.fn();
    socketAuthMiddleware(sockTest, next1);
    expect(sockTest.userId).toBe('sock-1');
    expect(sockTest.userRole).toBe('JOB_SEEKER');
    expect(next1).toHaveBeenCalledWith();

    const validToken = jwt.sign({ id: 'sock-2', role: 'ADMIN' }, secret);
    const sockHeader = { handshake: { auth: {}, headers: { authorization: `Bearer ${validToken}` } } };
    const next2 = jest.fn();
    socketAuthMiddleware(sockHeader, next2);
    expect(sockHeader.userId).toBe('sock-2');
    expect(sockHeader.userRole).toBe('ADMIN');
    expect(next2).toHaveBeenCalledWith();

    const sockInvalid = { handshake: { auth: { token: 'invalid.jwt.token' } } };
    const next3 = jest.fn();
    socketAuthMiddleware(sockInvalid, next3);
    expect(next3.mock.calls[0][0]).toBeInstanceOf(Error);
  });

  it('notification.validator xử lý isRead true/false/string/sai và schema hệ thống', () => {
    expect(getNotificationsQuerySchema.parse({ isRead: 'true' }).isRead).toBe(true);
    expect(getNotificationsQuerySchema.parse({ isRead: true }).isRead).toBe(true);
    expect(getNotificationsQuerySchema.parse({ isRead: 'false' }).isRead).toBe(false);
    expect(getNotificationsQuerySchema.parse({ isRead: false }).isRead).toBe(false);
    expect(getNotificationsQuerySchema.safeParse({ isRead: 'not-bool' }).success).toBe(false);

    const validSys = createSystemNotificationSchema.parse({
      recipientId: 'a0000000-0000-0000-0000-000000000001',
      title: 'Hello',
      content: 'World',
    });
    expect(validSys.type).toBe('SYSTEM');
  });

  it('errors.util, response.util và errorHandler xử lý đầy đủ các nhánh mặc định', () => {
    expect(new AppError('err', 500).statusCode).toBe(500);
    expect(new BadRequestError().statusCode).toBe(400);
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new ForbiddenError().statusCode).toBe(403);
    expect(new NotFoundError().statusCode).toBe(404);
    expect(new ConflictError().statusCode).toBe(409);

    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
    successResponse(res);
    expect(res.status).toHaveBeenCalledWith(200);
    errorResponse(res);
    expect(res.status).toHaveBeenCalledWith(500);

    errorHandler(new Error('unexpected boom'), {}, res, jest.fn());
    expect(res.status).toHaveBeenLastCalledWith(500);
  });
});
