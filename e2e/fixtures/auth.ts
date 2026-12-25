import crypto from 'node:crypto';
import path from 'node:path';
import { test as base, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { AUTH_DIR, buildStorageState } from '../global-setup.js';
import { ADMIN_URL, FRONTEND_URL } from '../playwright.config.js';
import { signToken } from './api.js';

type DualFixtures = {
  adminPage: Page;
  recruiterPage: Page;
  jobseekerAPage: Page;
  jobseekerBPage: Page;
};

/**
 * Tạo phiên người dùng riêng biệt với UUID ngẫu nhiên để tránh xung đột dữ liệu giữa các lần chạy.
 */
export async function createUserSession(
  browser: Browser,
  role: 'RECRUITER' | 'JOB_SEEKER'
) {
  const userId = crypto.randomUUID();
  const prefix = role === 'RECRUITER' ? 'recruiter' : 'seeker';
  const user = {
    id: userId,
    userId,
    email: `${prefix}-${userId.slice(0, 8)}@e2e.jobloria.vn`,
    fullName: role === 'RECRUITER' ? 'E2E Recruiter' : 'E2E Job Seeker',
    role,
  };
  const context = await browser.newContext({
    baseURL: FRONTEND_URL,
    storageState: buildStorageState(FRONTEND_URL, user),
  });
  const page = await context.newPage();
  const token = signToken(user);

  return {
    user,
    token,
    page,
    close: () => context.close(),
  };
}

export async function createRecruiterSession(browser: Browser) {
  return createUserSession(browser, 'RECRUITER');
}

export const test = base.extend<DualFixtures>({
  adminPage: async ({ browser }, use) => {
    const context: BrowserContext = await browser.newContext({
      baseURL: ADMIN_URL,
      storageState: path.join(AUTH_DIR, 'admin.json'),
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  recruiterPage: async ({ browser }, use) => {
    const context: BrowserContext = await browser.newContext({
      baseURL: FRONTEND_URL,
      storageState: path.join(AUTH_DIR, 'recruiter.json'),
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  jobseekerAPage: async ({ browser }, use) => {
    const context: BrowserContext = await browser.newContext({
      baseURL: FRONTEND_URL,
      storageState: path.join(AUTH_DIR, 'jobseekerA.json'),
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
  jobseekerBPage: async ({ browser }, use) => {
    const context: BrowserContext = await browser.newContext({
      baseURL: FRONTEND_URL,
      storageState: path.join(AUTH_DIR, 'jobseekerB.json'),
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect } from '@playwright/test';
