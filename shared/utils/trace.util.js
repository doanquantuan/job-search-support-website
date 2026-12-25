import { AsyncLocalStorage } from 'node:async_hooks';
import crypto from 'node:crypto';

export const TRACE_HEADER = 'x-trace-id';
export const CORRELATION_HEADER = 'x-correlation-id';

const traceStorage = new AsyncLocalStorage();

export function generateTraceId() {
  return crypto.randomUUID();
}

export function extractTraceId(headers = {}) {
  if (!headers || typeof headers !== 'object') return null;

  for (const [key, value] of Object.entries(headers)) {
    const lower = key.toLowerCase();
    if (lower === TRACE_HEADER || lower === CORRELATION_HEADER) {
      const candidate = Array.isArray(value) ? value[0] : value;
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim().slice(0, 128);
      }
    }
  }
  return null;
}

export function getCurrentTraceId() {
  return traceStorage.getStore()?.traceId || null;
}

export function runWithTraceId(traceId, fn) {
  const effectiveTraceId =
    typeof traceId === 'string' && traceId.trim() ? traceId.trim().slice(0, 128) : generateTraceId();
  return traceStorage.run({ traceId: effectiveTraceId }, fn);
}

export function traceMiddleware(req, res, next) {
  const traceId = extractTraceId(req.headers) || generateTraceId();
  req.traceId = traceId;
  if (typeof res.setHeader === 'function') {
    res.setHeader(TRACE_HEADER, traceId);
  }
  return runWithTraceId(traceId, () => next());
}

export default {
  TRACE_HEADER,
  CORRELATION_HEADER,
  generateTraceId,
  extractTraceId,
  getCurrentTraceId,
  runWithTraceId,
  traceMiddleware,
};
