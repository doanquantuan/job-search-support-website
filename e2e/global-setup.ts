import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';

const FRONTEND_URL = process.env.E2E_FRONTEND_URL || 'http://127.0.0.1:53000';
const ADMIN_URL = process.env.E2E_ADMIN_URL || 'http://127.0.0.1:53001';
const GATEWAY_URL = process.env.E2E_GATEWAY_URL || 'http://127.0.0.1:55000';
const JWT_SECRET = process.env.JWT_ACCESS_SECRET || 'test_jwt_access_secret_32_chars_min';

export const AUTH_DIR = path.resolve('.auth');

export const E2E_USERS = {
  admin: {
    id: '99999999-0000-4000-8000-000000000001',
    userId: '99999999-0000-4000-8000-000000000001',
    email: 'admin@e2e.jobloria.vn',
    fullName: 'E2E Admin',
    role: 'ADMIN',
  },
  recruiter: {
    id: '10000000-0000-4000-8000-000000000003',
    userId: '10000000-0000-4000-8000-000000000003',
    email: 'recruiter@e2e.jobloria.vn',
    fullName: 'E2E Recruiter',
    role: 'RECRUITER',
  },
  jobseekerA: {
    id: '30000000-0000-4000-8000-000000000011',
    userId: '30000000-0000-4000-8000-000000000011',
    email: 'seekerA@e2e.jobloria.vn',
    fullName: 'Job Seeker A',
    role: 'JOB_SEEKER',
  },
  jobseekerB: {
    id: '30000000-0000-4000-8000-000000000012',
    userId: '30000000-0000-4000-8000-000000000012',
    email: 'seekerB@e2e.jobloria.vn',
    fullName: 'Job Seeker B',
    role: 'JOB_SEEKER',
  },
};

async function waitForHealth(url: string, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Dịch vụ đang khởi động
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Health check failed after ${timeoutMs}ms: ${url}`);
}

export function buildStorageState(origin: string, user: Record<string, string>) {
  const accessToken = jwt.sign(user, JWT_SECRET, { expiresIn: '2h' });
  const localStorage = [
    { name: 'accessToken', value: accessToken },
    { name: 'token', value: accessToken },
    { name: 'user', value: JSON.stringify(user) },
  ];

  if (user.role === 'ADMIN') {
    localStorage.push(
      { name: 'admin_access_token', value: accessToken },
      { name: 'admin_user', value: JSON.stringify(user) }
    );
  }

  return {
    cookies: [],
    origins: [
      {
        origin,
        localStorage,
      },
    ],
  };
}

export default async function globalSetup() {
  if (process.env.E2E_SKIP_HEALTHCHECK !== 'true') {
    await Promise.all([
      waitForHealth(`${GATEWAY_URL}/health`),
      waitForHealth(`${FRONTEND_URL}/health`),
      waitForHealth(`${ADMIN_URL}/health`),
    ]);
  }

  fs.mkdirSync(AUTH_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(AUTH_DIR, 'admin.json'),
    JSON.stringify(buildStorageState(ADMIN_URL, E2E_USERS.admin), null, 2)
  );
  fs.writeFileSync(
    path.join(AUTH_DIR, 'recruiter.json'),
    JSON.stringify(buildStorageState(FRONTEND_URL, E2E_USERS.recruiter), null, 2)
  );
  fs.writeFileSync(
    path.join(AUTH_DIR, 'jobseekerA.json'),
    JSON.stringify(buildStorageState(FRONTEND_URL, E2E_USERS.jobseekerA), null, 2)
  );
  fs.writeFileSync(
    path.join(AUTH_DIR, 'jobseekerB.json'),
    JSON.stringify(buildStorageState(FRONTEND_URL, E2E_USERS.jobseekerB), null, 2)
  );
}
