import { timingSafeEqual } from 'node:crypto';
import { UnauthorizedError } from '../utils/errors.util.js';

export const requireInternalService = (req, _res, next) => {
  const key = process.env.INTERNAL_SERVICE_KEY;
  const suppliedKey = req.get('x-internal-service-key');
  if (key && suppliedKey) {
    const expected = Buffer.from(key);
    const provided = Buffer.from(suppliedKey);
    if (expected.length === provided.length && timingSafeEqual(expected, provided)) {
      return next();
    }
  }

  return next(new UnauthorizedError('Yêu cầu nội bộ không hợp lệ'));
};
