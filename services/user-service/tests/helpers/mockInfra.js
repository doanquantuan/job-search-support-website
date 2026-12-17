export const DEFAULT_TEST_JWT_SECRET = 'dev_jwt_access_secret_key_123456789';

export function ensureTestJwtSecret() {
  if (!process.env.JWT_ACCESS_SECRET) {
    process.env.JWT_ACCESS_SECRET = DEFAULT_TEST_JWT_SECRET;
  }
  return process.env.JWT_ACCESS_SECRET;
}

export function mockRedisAndBullMQ(jestInstance) {
  class MockRedis {
    on() {}
    get() {}
    setex() {}
    del() {}
    quit() {}
  }

  jestInstance.unstable_mockModule('ioredis', () => ({
    Redis: MockRedis,
    default: MockRedis,
  }));

  jestInstance.unstable_mockModule('bullmq', () => ({
    Queue: class {
      add() {}
      close() {}
    },
    Worker: class {
      on() {}
      close() {}
    },
  }));
}
