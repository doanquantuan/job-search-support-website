const { randomBytes } = require('node:crypto');

process.env.NODE_ENV = 'test';
for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'INTERNAL_SERVICE_KEY', 'OTP_SECRET']) {
  process.env[key] = randomBytes(32).toString('hex');
}
