import { getInternalServiceHeaders } from '#shared/middlewares/internal-auth.middleware.js';

const JOB_COUNTS_TTL_MS = 30 * 1000;
const JOB_COUNTS_CACHE_MAX = 500;
const FETCH_TIMEOUT_MS = 2000;
const BATCH_SIZE = 50;

const countsCache = new Map();

const getJobServiceBaseUrl = () => {
  if (process.env.JOB_SERVICE_URL) {
    return process.env.JOB_SERVICE_URL.replace(/\/+$/, '');
  }
  const currentPort = String(process.env.PORT || '5003');
  return currentPort === '5003' ? 'http://localhost:5004' : 'http://localhost:5003';
};

const isCacheEnabled = () => process.env.NODE_ENV !== 'test';

const getCachedCount = (companyId) => {
  if (!isCacheEnabled()) return undefined;
  const entry = countsCache.get(companyId);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    countsCache.delete(companyId);
    return undefined;
  }
  return entry.count;
};

const setCachedCount = (companyId, count) => {
  if (!isCacheEnabled()) return;
  if (countsCache.size >= JOB_COUNTS_CACHE_MAX) {
    const oldestKey = countsCache.keys().next().value;
    if (oldestKey) countsCache.delete(oldestKey);
  }
  countsCache.set(companyId, {
    count,
    expiresAt: Date.now() + JOB_COUNTS_TTL_MS,
  });
};

export const clearJobCountsCache = () => {
  countsCache.clear();
};

/**
 * Lấy số lượng tin tuyển dụng đang mở (PUBLISHED) theo danh sách companyId từ job-service.
 * Có timeout, batching và cache TTL ngắn để tránh chậm hoặc nghẽn khi gọi chéo service.
 */
export const fetchCompanyJobCountsMap = async (companyIds = []) => {
  const uniqueIds = [...new Set((companyIds || []).filter(Boolean))];
  if (uniqueIds.length === 0) return {};

  const result = {};
  const missingIds = [];

  for (const id of uniqueIds) {
    const cached = getCachedCount(id);
    if (cached !== undefined) {
      result[id] = cached;
    } else {
      missingIds.push(id);
    }
  }

  if (missingIds.length === 0) return result;

  const baseUrl = getJobServiceBaseUrl();
  const chunks = [];
  for (let i = 0; i < missingIds.length; i += BATCH_SIZE) {
    chunks.push(missingIds.slice(i, i + BATCH_SIZE));
  }

  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const url = `${baseUrl}/api/v1/jobs/internal/company-counts?companyIds=${encodeURIComponent(chunk.join(','))}`;
        const res = await fetch(url, {
          headers: getInternalServiceHeaders(),
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        });
        if (!res.ok) return;
        const json = await res.json();
        const data = json?.data || {};
        for (const id of chunk) {
          const count = Number(data[id]) || 0;
          result[id] = count;
          setCachedCount(id, count);
        }
      } catch {
        // Fallback an toàn: không làm hỏng API danh sách công ty nếu job-service tạm thời chậm/lỗi
      }
    })
  );

  return result;
};

/**
 * Lấy số lượng tin tuyển dụng đang mở cho 1 công ty cụ thể.
 */
export const fetchSingleCompanyJobCount = async (companyId) => {
  if (!companyId) return 0;
  const cached = getCachedCount(companyId);
  if (cached !== undefined) return cached;

  try {
    const baseUrl = getJobServiceBaseUrl();
    const url = `${baseUrl}/api/v1/jobs/internal/company/${encodeURIComponent(companyId)}/count`;
    const res = await fetch(url, {
      headers: getInternalServiceHeaders(),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return 0;
    const json = await res.json();
    const count = Number(json?.data?.activeJobsCount) || 0;
    setCachedCount(companyId, count);
    return count;
  } catch {
    return 0;
  }
};
