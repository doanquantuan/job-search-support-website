import { describe, test, expect, jest, beforeAll, beforeEach } from '@jest/globals';

const mockRedis = {
  status: 'ready',
  incr: jest.fn(),
  expire: jest.fn(),
  ttl: jest.fn(),
};

jest.unstable_mockModule('../../src/config/redis.js', () => ({
  default: mockRedis,
}));

let rateLimiter;

beforeAll(async () => {
  const mod = await import('../../src/utils/rateLimiter.util.js');
  rateLimiter = mod.default;
});

beforeEach(() => {
  jest.clearAllMocks();
  mockRedis.status = 'ready';
  rateLimiter.constructor.inMemoryMap.clear();
});

describe('RateLimiter - Unit Tests', () => {
  test('cho phép đi qua khi identifier rỗng', async () => {
    const res = await rateLimiter.checkRateLimit('rate:test', '', 5, 60);
    expect(res).toEqual({ allowed: true, count: 0, ttl: 0 });
  });

  test('dùng Redis khi trạng thái ready và kiểm tra sát biên 5 (cho phép) vs 6 (chặn)', async () => {
    mockRedis.incr
      .mockResolvedValueOnce(1)
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(6);
    mockRedis.expire.mockResolvedValue(1);
    mockRedis.ttl.mockResolvedValue(120);

    const first = await rateLimiter.checkRateLimit('rate:report', 'u1', 5, 3600);
    expect(first).toEqual({ allowed: true, count: 1, ttl: 120 });
    expect(mockRedis.expire).toHaveBeenCalledWith('rate:report:u1', 3600);

    const atLimit = await rateLimiter.checkRateLimit('rate:report', 'u1', 5, 3600);
    expect(atLimit).toEqual({ allowed: true, count: 5, ttl: 120 });

    const exceeded = await rateLimiter.checkRateLimit('rate:report', 'u1', 5, 3600);
    expect(exceeded).toEqual({ allowed: false, count: 6, ttl: 120 });
  });

  test('fallback sang in-memory khi Redis lỗi hoặc chưa sẵn sàng', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      mockRedis.incr.mockRejectedValue(new Error('Redis timeout'));

      const r1 = await rateLimiter.checkRateLimit('rate:report', 'u2', 2, 60);
      const r2 = await rateLimiter.checkRateLimit('rate:report', 'u2', 2, 60);
      const r3 = await rateLimiter.checkRateLimit('rate:report', 'u2', 2, 60);

      expect(r1.allowed).toBe(true);
      expect(r2.allowed).toBe(true);
      expect(r3.allowed).toBe(false);
      expect(r3.count).toBe(3);
    } finally {
      warnSpy.mockRestore();
    }
  });
});
