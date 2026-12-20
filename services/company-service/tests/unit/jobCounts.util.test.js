import { jest } from '@jest/globals';
import {
  fetchCompanyJobCountsMap,
  fetchSingleCompanyJobCount,
  clearJobCountsCache,
} from '../../src/utils/jobCounts.util.js';

describe('jobCounts.util Unit Tests', () => {
  const prevEnv = { ...process.env };

  beforeEach(() => {
    jest.restoreAllMocks();
    process.env = { ...prevEnv };
    process.env.JOB_SERVICE_URL = 'http://job-service:5003';
    process.env.INTERNAL_SERVICE_KEY = 'internal-key-xyz';
    clearJobCountsCache();
  });

  afterEach(() => {
    jest.useRealTimers();
    process.env = prevEnv;
  });

  it('trả về {} ngay khi danh sách companyIds rỗng mà không gọi fetch', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    expect(await fetchCompanyJobCountsMap([])).toEqual({});
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('chia batch 50 ID và gửi kèm header x-internal-service-key', async () => {
    const ids = Array.from({ length: 65 }, (_, i) => `c-${i}`);
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const parsed = new URL(url);
      const chunk = parsed.searchParams.get('companyIds').split(',');
      const data = Object.fromEntries(chunk.map((id, idx) => [id, idx + 1]));
      return { ok: true, json: async () => ({ data }) };
    });

    const result = await fetchCompanyJobCountsMap(ids);

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[0][1].headers).toEqual({
      'x-internal-service-key': 'internal-key-xyz',
    });
    expect(Object.keys(result)).toHaveLength(65);
    expect(result['c-0']).toBe(1);
    expect(result['c-50']).toBe(1);
  });

  it('dùng cache TTL 30s khi NODE_ENV != test và tự hết hạn sau 30s', async () => {
    jest.useFakeTimers();
    process.env.NODE_ENV = 'development';
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { c1: 7 } }),
    });

    const first = await fetchCompanyJobCountsMap(['c1']);
    const second = await fetchCompanyJobCountsMap(['c1']);
    expect(first).toEqual({ c1: 7 });
    expect(second).toEqual({ c1: 7 });
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    jest.advanceTimersByTime(31000);
    await fetchCompanyJobCountsMap(['c1']);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('không cache khi NODE_ENV=test', async () => {
    process.env.NODE_ENV = 'test';
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ data: { c1: 3 } }),
    });

    await fetchCompanyJobCountsMap(['c1']);
    await fetchCompanyJobCountsMap(['c1']);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('fallback an toàn {} hoặc 0 khi job-service trả 500 hoặc lỗi mạng', async () => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 500 });
    expect(await fetchCompanyJobCountsMap(['c1'])).toEqual({});

    jest.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('ETIMEDOUT'));
    expect(await fetchSingleCompanyJobCount('c1')).toBe(0);
  });
});
