import { test, expect, createRecruiterSession } from '../../fixtures/auth.js';
import { E2E_USERS } from '../../global-setup.js';
import {
  registerVerificationCompany,
  signToken,
  verifyCompanyViaApi,
} from '../../fixtures/api.js';
import { AdminCompanyApprovalPage } from '../../pages/AdminCompanyApprovalPage.js';
import { NotificationBell } from '../../pages/NotificationBell.js';

test.describe('Company Verification & Realtime Notification E2E', () => {
  test('E5 @full: nhà tuyển dụng xem trạng thái PENDING trên trang xác thực', async ({
    browser,
  }) => {
    const suffix = String(Date.now());
    const recruiterSession = await createRecruiterSession(browser);
    try {
      await registerVerificationCompany(recruiterSession.token, suffix);

      await recruiterSession.page.goto('/recruiter/verification');
      await expect(
        recruiterSession.page.getByText(/PENDING|Chờ xác thực|Chờ duyệt|hàng đợi phê duyệt/i)
      ).toBeVisible();
    } finally {
      await recruiterSession.close();
    }
  });

  test('E6 @smoke: admin duyệt công ty -> recruiter nhận thông báo realtime và công ty lên trang public', async ({
    adminPage,
    browser,
    page,
  }) => {
    const suffix = `e6-${Date.now()}`;
    const recruiterSession = await createRecruiterSession(browser);
    try {
      const created = await registerVerificationCompany(recruiterSession.token, suffix);
      const companyName = created.data?.companyName || `E2E Tech ${suffix}`;
      const taxCode = created.data?.taxCode;

      // 1. Phiên Recruiter mở sẵn và kết nối Socket.IO
      await recruiterSession.page.goto('/recruiter/dashboard');
      const bell = new NotificationBell(recruiterSession.page);
      await expect(bell.bellButton).toBeVisible();

      // 2. Phiên Admin song song lọc Chờ xác thực, tìm theo MST và bấm Xác thực
      const approvalPage = new AdminCompanyApprovalPage(adminPage);
      await approvalPage.goto('PENDING');
      if (taxCode) {
        await approvalPage.searchByKeyword(taxCode);
      }

      const row = approvalPage.table.locator('tr', { hasText: companyName }).first();
      await expect(row).toBeVisible();
      await row.getByRole('button', { name: 'Xác thực' }).click();
      await adminPage
        .getByRole('button', { name: /Xác nhận duyệt|Xác nhận cấp Tick Xanh/i })
        .click();

      // 3. Recruiter nhận badge/thông báo realtime không cần F5
      await expect(bell.unreadBadge).toBeVisible({ timeout: 15_000 });

      // 4. Công ty xuất hiện ở trang public
      await page.goto(`/companies?search=${encodeURIComponent(companyName)}`);
      await expect(page.getByText(companyName)).toBeVisible();
    } finally {
      await recruiterSession.close();
    }
  });

  test('E7 @full: admin từ chối có lý do -> recruiter thấy lý do, khách không thấy trên public', async ({
    browser,
    page,
  }) => {
    const suffix = `e7-${Date.now()}`;
    const recruiterSession = await createRecruiterSession(browser);
    try {
      const adminToken = signToken(E2E_USERS.admin);
      const created = await registerVerificationCompany(recruiterSession.token, suffix);
      const companyId = created.data?.companyId;
      const companyName = created.data?.companyName || `E2E Tech ${suffix}`;

      if (companyId) {
        await verifyCompanyViaApi(adminToken, companyId, 'REJECTED', 'GPKD bị mờ không đọc được');
      }

      await recruiterSession.page.goto('/recruiter/verification');
      await expect(recruiterSession.page.getByText(/GPKD bị mờ không đọc được/i)).toBeVisible();

      const searchResponsePromise = page.waitForResponse(
        (res) =>
          res.url().includes('/api/v1/companies') &&
          !res.url().includes('/suggest') &&
          !res.url().includes('/filters') &&
          res.url().includes('search=')
      );
      await page.goto(`/companies?search=${encodeURIComponent(companyName)}`);
      await searchResponsePromise;
      await expect(page.getByText(companyName)).toHaveCount(0);
    } finally {
      await recruiterSession.close();
    }
  });
});
