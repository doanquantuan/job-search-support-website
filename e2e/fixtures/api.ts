import jwt from 'jsonwebtoken';

const API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:55000/api/v1';
const COMPANY_DIRECT_URL = process.env.E2E_COMPANY_URL || 'http://127.0.0.1:55004/api/v1';
const NOTIFICATION_DIRECT_URL = process.env.E2E_NOTIFICATION_URL || 'http://127.0.0.1:55007/api/v1';
const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'test_jwt_access_secret_32_chars_min';
const INTERNAL_KEY = process.env.INTERNAL_SERVICE_KEY || 'test_internal_service_key_32_chars';

export function signToken(user: { id: string; role: string; email?: string }) {
  return jwt.sign(user, JWT_SECRET, { expiresIn: '1h' });
}

export async function apiRequest(
  path: string,
  options: { method?: string; token?: string; body?: unknown; baseUrl?: string; internal?: boolean } = {}
) {
  const headers: Record<string, string> = {};
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.internal) headers['x-internal-service-key'] = INTERNAL_KEY;
  if (options.body && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${options.baseUrl || API_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body
      ? options.body instanceof FormData
        ? options.body
        : JSON.stringify(options.body)
      : undefined,
  });

  const json = await res.json().catch(() => null);
  return {
    status: res.status,
    ok: res.ok,
    data: (json?.data ?? json) as Record<string, any> | null,
    raw: json,
  };
}

function assertApiOk<T extends { status: number; ok: boolean; raw: unknown }>(label: string, res: T): T {
  if (!res.ok) {
    throw new Error(`${label} failed (${res.status}): ${JSON.stringify(res.raw)}`);
  }
  return res;
}

export async function registerVerificationCompany(token: string, suffix: string) {
  const form = new FormData();
  const uniqueTaxDigits = `${String(Date.now()).slice(-4)}${String(Math.floor(100 + Math.random() * 900))}`;
  form.append('companyName', `E2E Tech ${suffix}`);
  form.append('taxCode', `010${uniqueTaxDigits}`);
  form.append('companySize', 'SIZE_51_200');
  form.append('industry', 'Phát triển Phần mềm');
  form.append('email', `hr-${suffix}@e2e.vn`);
  form.append('phone', '0901234567');
  form.append('province', 'Hà Nội');
  form.append('address', 'Cầu Giấy, Hà Nội');
  form.append(
    'businessLicense',
    new Blob(['%PDF-1.4\n%E2E test license\n'], { type: 'application/pdf' }),
    `license-${suffix}.pdf`
  );

  const res = await apiRequest('/companies/verification', {
    method: 'POST',
    token,
    body: form,
    baseUrl: COMPANY_DIRECT_URL,
  });
  return assertApiOk('registerVerificationCompany', res);
}

export async function verifyCompanyViaApi(
  adminToken: string,
  companyId: string,
  status: 'APPROVED' | 'REJECTED',
  reasonOrNote?: string
) {
  const res = await apiRequest(`/companies/${companyId}/verification`, {
    method: 'PATCH',
    token: adminToken,
    baseUrl: COMPANY_DIRECT_URL,
    body:
      status === 'REJECTED'
        ? { status, rejectionReason: reasonOrNote || 'Hồ sơ chưa hợp lệ' }
        : { status, adminNote: reasonOrNote || 'Đã duyệt qua E2E' },
  });
  return assertApiOk('verifyCompanyViaApi', res);
}

export async function createSystemNotificationViaApi(payload: {
  recipientId: string;
  title: string;
  content: string;
  type?: string;
  targetUrl?: string;
}) {
  const res = await apiRequest('/notifications/system', {
    method: 'POST',
    internal: true,
    baseUrl: NOTIFICATION_DIRECT_URL,
    body: payload,
  });
  return assertApiOk('createSystemNotificationViaApi', res);
}

export async function getFirstApprovedCompany() {
  const res = await apiRequest('/companies?limit=1');
  assertApiOk('getFirstApprovedCompany', res);
  const companies = Array.isArray(res.data?.companies) ? res.data.companies : [];
  const first = companies[0];
  if (!first?.companyId && !first?.id) {
    throw new Error('Không tìm thấy công ty APPROVED nào để chạy test E2E');
  }
  return {
    companyId: String(first.companyId || first.id),
    companyName: String(first.companyName || first.name || ''),
  };
}
