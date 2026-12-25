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
