import { describe, test, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { TEST_IDS } from '../helpers/testUtils.js';

const mockPrisma = {
  jobPost: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    upsert: jest.fn(),
    updateMany: jest.fn(),
  },
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({
  default: mockPrisma,
}));

const { CompanyClient } = await import('../../src/rabbitmq/companyClient.js');
const { JobClient } = await import('../../src/rabbitmq/jobClient.js');

const { RECRUITER_ID, COMPANY_ID, OTHER_COMPANY_ID, JOB_ID } = TEST_IDS;

describe('RabbitMQ RPC Clients (CompanyClient & JobClient) - Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('UT-RPC-01: CompanyClient tạo replyTo và exclusive responseQueue tách biệt cho từng replica instance', () => {
    const replicaA = new CompanyClient();
    const replicaB = new CompanyClient();

    expect(replicaA.instanceId).not.toBe(replicaB.instanceId);
    expect(replicaA.responseQueue).not.toBe(replicaB.responseQueue);
    expect(replicaA.replyTo).not.toBe(replicaB.replyTo);
    expect(replicaA.replyTo).toMatch(/^reply\.application_service\.company\./);
    expect(replicaA.responseQueue).toMatch(/^application_service_company_reply_/);
  });

  test('UT-RPC-02: CompanyClient cache TTL hoạt động đúng (hit, miss, expired) và handleResponse xử lý success/error/unknown', async () => {
    const client = new CompanyClient('comp-pod-1');

    expect(client._getCached('missing')).toBeNull();
    client._setCached('k1', { name: 'TechNova' });
    expect(client._getCached('k1')).toEqual({ name: 'TechNova' });

    client.cache.set('expired', { value: 'old', expiresAt: Date.now() - 10 });
    expect(client._getCached('expired')).toBeNull();
    expect(client.cache.has('expired')).toBe(false);

    // Unknown correlationId bị bỏ qua an toàn
    client.handleResponse({ correlationId: 'unknown', success: true, data: {} });
    client.handleResponse(null);

    const okPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 5000);
      client.pendingRequests.set('corr-ok', { resolve, reject, timer });
    });
    client.handleResponse({ data: { correlationId: 'corr-ok', success: true, data: { companyId: COMPANY_ID } } });
    expect(await okPromise).toEqual({ companyId: COMPANY_ID });

    const failPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 5000);
      client.pendingRequests.set('corr-fail', { resolve, reject, timer });
    });
    client.handleResponse({ data: { correlationId: 'corr-fail', success: false, error: 'Company not found' } });
    await expect(failPromise).rejects.toThrow(/Company not found/);
  });

  test('UT-RPC-03: CompanyClient.getCompanyIdByRecruiter ưu tiên local DB -> cache -> RabbitMQ RPC và backfill', async () => {
    const client = new CompanyClient('comp-pod-2');
    expect(await client.getCompanyIdByRecruiter(null)).toBeNull();

    // 1. Trúng local DB
    mockPrisma.jobPost.findFirst.mockResolvedValueOnce({ companyId: COMPANY_ID });
    expect(await client.getCompanyIdByRecruiter(RECRUITER_ID)).toBe(COMPANY_ID);

    // 2. Miss local DB -> gọi RPC, cache và backfill jobPost
    mockPrisma.jobPost.findFirst.mockResolvedValueOnce(null);
    mockPrisma.jobPost.updateMany.mockResolvedValueOnce({ count: 1 });
    const sendSpy = jest.spyOn(client, 'sendRequest').mockResolvedValueOnce({
      companyId: OTHER_COMPANY_ID,
    });

    expect(await client.getCompanyIdByRecruiter(RECRUITER_ID)).toBe(OTHER_COMPANY_ID);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(sendSpy).toHaveBeenCalledWith('company.get_by_user', { userId: RECRUITER_ID });
    expect(mockPrisma.jobPost.updateMany).toHaveBeenCalledWith({
      where: { recruiterId: RECRUITER_ID, companyId: null },
      data: { companyId: OTHER_COMPANY_ID },
    });

    // 3. Lần kế tiếp trúng memory cache, không gọi lại RPC
    expect(await client.getCompanyIdByRecruiter(RECRUITER_ID)).toBe(OTHER_COMPANY_ID);
    expect(sendSpy).toHaveBeenCalledTimes(1);

    // 4. Lỗi RPC trả null an toàn (với non-UUID bỏ qua local DB)
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    sendSpy.mockRejectedValueOnce(new Error('RPC timeout'));
    expect(await client.getCompanyIdByRecruiter('non-uuid-recruiter')).toBeNull();
  });

  test('UT-RPC-04: CompanyClient.getCompanyById và getCompaniesBatch tối ưu cache, khử trùng lặp và chịu lỗi', async () => {
    const client = new CompanyClient('comp-pod-3');
    expect(await client.getCompanyById(null)).toBeNull();
    expect(await client.getCompaniesBatch([])).toEqual([]);
    expect(await client.getCompaniesBatch(null)).toEqual([]);

    let singleCalls = 0;
    const sendSpy = jest.spyOn(client, 'sendRequest').mockImplementation(async (rk, data) => {
      if (rk === 'company.get_by_id') {
        singleCalls += 1;
        return { companyId: data.companyId, companyName: 'TechNova' };
      }
      if (rk === 'company.get_batch_by_ids') {
        expect(data.companyIds).toEqual([OTHER_COMPANY_ID]);
        return [{ companyId: OTHER_COMPANY_ID, companyName: 'FinTech Nova' }];
      }
      return null;
    });

    // getCompanyById + cache hit
    const c1 = await client.getCompanyById(COMPANY_ID);
    const c1Cached = await client.getCompanyById(COMPANY_ID);
    expect(c1.companyName).toBe('TechNova');
    expect(c1Cached.companyName).toBe('TechNova');
    expect(singleCalls).toBe(1);

    // getCompaniesBatch chỉ hỏi OTHER_COMPANY_ID vì COMPANY_ID đã có trong cache
    const batch = await client.getCompaniesBatch([COMPANY_ID, OTHER_COMPANY_ID, COMPANY_ID, null]);
    expect(batch).toHaveLength(2);

    // Toàn bộ đã nằm trong cache -> không gọi RPC
    sendSpy.mockImplementation(async () => {
      throw new Error('Should not be called');
    });
    const fullCached = await client.getCompaniesBatch([COMPANY_ID, OTHER_COMPANY_ID]);
    expect(fullCached).toHaveLength(2);

    // Lỗi RPC khi hỏi ID mới vẫn trả về phần đã có trong cache
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const partialOnErr = await client.getCompaniesBatch([COMPANY_ID, '33333333-3333-4333-8333-333333333399']);
    expect(partialOnErr).toHaveLength(1);
    expect(await client.getCompanyById('33333333-3333-4333-8333-333333333399')).toBeNull();
  });

  test('UT-RPC-05: CompanyClient.close() hủy và reject toàn bộ pendingRequests và sendRequest trả null trong test env', async () => {
    const client = new CompanyClient('comp-pod-close');
    expect(await client.initConsumer()).toBeUndefined();
    expect(await client.sendRequest('company.get_by_id', { companyId: COMPANY_ID })).toBeNull();

    const pending = new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve('late'), 10000);
      client.pendingRequests.set('pending-1', { resolve, reject, timer });
    });

    client.close();
    expect(client.pendingRequests.size).toBe(0);
    await expect(pending).rejects.toThrow(/CompanyClient closed/);
  });

  test('UT-RPC-06: JobClient cô lập correlationId giữa các replica và xử lý success/error/close', async () => {
    const replicaA = new JobClient('pod-a');
    const replicaB = new JobClient('pod-b');

    expect(replicaA.replyTo).toBe('reply.application_service.job.pod-a');
    expect(replicaB.replyTo).toBe('reply.application_service.job.pod-b');
    expect(await replicaA.initConsumer()).toBeUndefined();
    expect(await replicaA.sendRequest('job.get_by_id', { jobId: JOB_ID })).toBeNull();

    let resolvedA = null;
    let resolvedB = null;
    const timerA = setTimeout(() => {}, 10000);
    const timerB = setTimeout(() => {}, 10000);

    replicaA.pendingRequests.set('corr-a', {
      resolve: (v) => { resolvedA = v; },
      reject: () => {},
      timer: timerA,
    });
    replicaB.pendingRequests.set('corr-b', {
      resolve: (v) => { resolvedB = v; },
      reject: () => {},
      timer: timerB,
    });

    replicaB.handleResponse({ data: { correlationId: 'corr-a', success: true, data: { jobId: 'j1' } } });
    expect(resolvedB).toBeNull();
    expect(replicaB.pendingRequests.has('corr-b')).toBe(true);

    replicaA.handleResponse({ data: { correlationId: 'corr-a', success: true, data: { jobId: 'j1' } } });
    expect(resolvedA).toEqual({ jobId: 'j1' });
    expect(replicaA.pendingRequests.has('corr-a')).toBe(false);

    const errPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve('late'), 10000);
      replicaA.pendingRequests.set('corr-err', { resolve, reject, timer });
    });
    replicaA.handleResponse({ correlationId: 'corr-err', success: false });
    await expect(errPromise).rejects.toThrow(/Không thể lấy thông tin từ job-service/);

    const closePromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => resolve('late'), 10000);
      replicaA.pendingRequests.set('corr-close', { resolve, reject, timer });
    });
    replicaA.close();
    expect(replicaA.pendingRequests.size).toBe(0);
    await expect(closePromise).rejects.toThrow(/JobClient closed/);

    clearTimeout(timerA);
    clearTimeout(timerB);
  });

  test('UT-RPC-07: JobClient.getJobById ưu tiên local DB replica, fallback RabbitMQ RPC + upsert và chịu lỗi an toàn', async () => {
    const client = new JobClient('job-pod-1');
    expect(await client.getJobById(null)).toBeNull();

    // 1. Có sẵn trong local DB
    mockPrisma.jobPost.findUnique.mockResolvedValueOnce({ jobId: JOB_ID, title: 'Local Job' });
    const local = await client.getJobById(JOB_ID);
    expect(local.title).toBe('Local Job');

    // 2. Miss local DB -> gọi RPC và upsert vào DB
    mockPrisma.jobPost.findUnique.mockResolvedValue(null);
    const sendSpy = jest.spyOn(client, 'sendRequest').mockResolvedValueOnce({
      jobId: JOB_ID,
      title: 'Remote Job',
      userId: RECRUITER_ID,
      companyId: COMPANY_ID,
      status: 'PUBLISHED',
    });
    mockPrisma.jobPost.upsert.mockImplementationOnce(async (args) => args.create);

    const remote = await client.getJobById(JOB_ID);
    expect(remote.title).toBe('Remote Job');
    expect(sendSpy).toHaveBeenCalledWith('job.get_by_id', { jobId: JOB_ID });
    expect(mockPrisma.jobPost.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ recruiterId: RECRUITER_ID }),
      })
    );

    // 3. RPC lỗi -> trả null an toàn
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    sendSpy.mockRejectedValueOnce(new Error('job-service unreachable'));
    expect(await client.getJobById(JOB_ID)).toBeNull();
  });
});
