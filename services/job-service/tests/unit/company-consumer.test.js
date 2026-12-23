import { jest } from '@jest/globals';

const redis = {
  status: 'ready',
  mget: jest.fn(),
  set: jest.fn(),
};

jest.unstable_mockModule('../../src/config/redis.js', () => ({ default: redis }));
jest.unstable_mockModule('#shared/rabbitmq/publisher.js', () => ({ publish: jest.fn() }));
jest.unstable_mockModule('#shared/rabbitmq/consumer.js', () => ({ consume: jest.fn() }));

const { default: companyBroker } = await import('../../src/rabbitmq/companyConsumer.js');

describe('getCompaniesBatch', () => {
  const first = { companyId: 'first', companyName: 'First' };
  const second = { companyId: 'second', companyName: 'Second' };

  beforeEach(() => {
    jest.resetAllMocks();
    redis.set.mockResolvedValue('OK');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('reads unique keys with one Redis command and skips RabbitMQ on a full hit', async () => {
    redis.mget.mockResolvedValue([JSON.stringify(first), JSON.stringify(second)]);
    const sendRequest = jest.spyOn(companyBroker, 'sendRequest');

    await expect(companyBroker.getCompaniesBatch(['first', 'second', 'first', null]))
      .resolves.toEqual([first, second]);
    expect(redis.mget).toHaveBeenCalledTimes(1);
    expect(redis.mget).toHaveBeenCalledWith(['cache:company:first', 'cache:company:second']);
    expect(sendRequest).not.toHaveBeenCalled();
  });

  test.each([null, '{invalid', 'null', JSON.stringify(first)])(
    'fetches only the missing company when its cache value is %s',
    async cachedSecond => {
      redis.mget.mockResolvedValue([JSON.stringify(first), cachedSecond]);
      const sendRequest = jest.spyOn(companyBroker, 'sendRequest').mockResolvedValue([second]);

      await expect(companyBroker.getCompaniesBatch(['first', 'second'])).resolves.toEqual([first, second]);
      expect(sendRequest).toHaveBeenCalledWith('company.get_batch_by_ids', { companyIds: ['second'] });
      expect(redis.set).toHaveBeenCalledWith('cache:company:second', JSON.stringify(second), 'EX', 3600);
    },
  );

  test('falls back to RabbitMQ when the Redis batch fails', async () => {
    redis.mget.mockRejectedValue(new Error('Redis unavailable'));
    const sendRequest = jest.spyOn(companyBroker, 'sendRequest').mockResolvedValue([first, second]);

    await expect(companyBroker.getCompaniesBatch(['first', 'second'])).resolves.toEqual([first, second]);
    expect(sendRequest).toHaveBeenCalledWith('company.get_batch_by_ids', { companyIds: ['first', 'second'] });
  });
});
