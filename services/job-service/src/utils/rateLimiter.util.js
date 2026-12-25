import redis from '../config/redis.js';

class RateLimiter {

  async checkRateLimit(keyPrefix, identifier, maxAttempts, windowSeconds = 3600) {
    if (!identifier) {
      return { allowed: true, count: 0, ttl: 0 };
    }

    const key = `${keyPrefix}:${identifier}`;

    if (redis && redis.status === 'ready') {
      try {
        const count = await redis.incr(key);
        if (count === 1) {
          await redis.expire(key, windowSeconds);
        }
        const ttl = await redis.ttl(key);
        return {
          allowed: count <= maxAttempts,
          count,
          ttl: ttl > 0 ? ttl : windowSeconds,
        };
      } catch (err) {
        console.warn(`[RateLimiter] Lỗi Redis key ${key}: ${err.message}. Tiếp tục dự phòng.`);
      }
    }

    return this.checkInMemory(key, maxAttempts, windowSeconds);
  }

  static inMemoryMap = new Map();

  checkInMemory(key, maxAttempts, windowSeconds) {
    const now = Date.now();
    const entry = RateLimiter.inMemoryMap.get(key);

    if (!entry || entry.expiresAt <= now) {
      RateLimiter.inMemoryMap.set(key, {
        count: 1,
        expiresAt: now + windowSeconds * 1000,
      });
      return { allowed: true, count: 1, ttl: windowSeconds };
    }

    entry.count += 1;
    const ttl = Math.ceil((entry.expiresAt - now) / 1000);
    return {
      allowed: entry.count <= maxAttempts,
      count: entry.count,
      ttl,
    };
  }
}

export default new RateLimiter();
