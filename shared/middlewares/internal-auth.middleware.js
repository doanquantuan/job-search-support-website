import crypto from 'node:crypto';
import { UnauthorizedError, ForbiddenError } from '../utils/errors.util.js';
import { getCurrentTraceId, TRACE_HEADER } from '../utils/trace.util.js';

let hasWarnedMissingKey = false;

const sha256Digest = (value) =>
  crypto.createHash('sha256').update(String(value), 'utf8').digest();

const safeEquals = (a, b) =>
  crypto.timingSafeEqual(sha256Digest(a), sha256Digest(b));

/**
 * Middleware xác thực giao tiếp nội bộ giữa các microservice qua header `x-internal-service-key`.
 * Có thể tắt tạm thời khi chạy local bằng `ENFORCE_INTERNAL_AUTH=false`.
 */
export const authenticateInternalService = (req, _res, next) => {
  if (process.env.ENFORCE_INTERNAL_AUTH === 'false') {
    return next();
  }

  const rawProvided = req.headers['x-internal-service-key'];
  const providedKey = typeof rawProvided === 'string' ? rawProvided.trim() : '';

  if (!providedKey) {
    return next(new UnauthorizedError('Thiếu khóa xác thực dịch vụ nội bộ'));
  }

  const configuredKeys = [
    process.env.INTERNAL_SERVICE_KEY,
    process.env.INTERNAL_SERVICE_KEY_NEXT,
  ]
    .map((key) => (typeof key === 'string' ? key.trim() : ''))
    .filter(Boolean);

  if (configuredKeys.length === 0) {
    if (!hasWarnedMissingKey && process.env.NODE_ENV !== 'test') {
      hasWarnedMissingKey = true;
      console.warn('[InternalAuth] INTERNAL_SERVICE_KEY chưa được cấu hình — từ chối toàn bộ request nội bộ.');
    }
    return next(new ForbiddenError('Khóa xác thực dịch vụ nội bộ chưa được cấu hình'));
  }

  const matched = configuredKeys.some((candidate) => safeEquals(providedKey, candidate));
  if (!matched) {
    return next(new ForbiddenError('Khóa xác thực dịch vụ nội bộ không hợp lệ'));
  }

  req.isInternalService = true;
  return next();
};

/**
 * Tạo headers chuẩn khi gọi HTTP sang endpoint `/internal/*` của microservice khác.
 */
export const getInternalServiceHeaders = () => {
  const key = typeof process.env.INTERNAL_SERVICE_KEY === 'string'
    ? process.env.INTERNAL_SERVICE_KEY.trim()
    : '';
  const headers = key ? { 'x-internal-service-key': key } : {};
  const traceId = getCurrentTraceId();
  if (traceId) {
    headers[TRACE_HEADER] = traceId;
  }
  return headers;
};

export default {
  authenticateInternalService,
  getInternalServiceHeaders,
};
