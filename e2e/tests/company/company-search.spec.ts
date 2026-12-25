import { test, expect, createUserSession } from '../../fixtures/auth.js';
import { getFirstApprovedCompany } from '../../fixtures/api.js';
import { CompanyListPage } from '../../pages/CompanyListPage.js';
import { CompanyDetailPage } from '../../pages/CompanyDetailPage.js';
import { TEST_COMPANIES } from '../../../services/company-service/prisma/seed.test.js';

test.describe('Company Discovery & Follow E2E', () => {
  test('E1 @smoke: khách tìm công ty không dấu, chọn nhiều bộ lọc, F5 giữ URL và xóa lọc', async ({
    page,
  }) => {
    const listPage = new CompanyListPage(page);
    await listPage.goto();

    await listPage.search('cong nghe');
    await expect(page).toHaveURL(/search=cong\+nghe|search=cong%20nghe/);
    await expect(listPage.cards.first()).toBeVisible();

    await listPage.selectSort('Nhiều việc tuyển nhất');
    await expect(page).toHaveURL(/sort=jobs/);

    const selectedIndustry = await listPage.toggleFirstIndustryCheckbox();
    await expect
      .poll(() => new URL(page.url()).searchParams.getAll('industries'))
      .toContain(selectedIndustry);

    // F5 tải lại trang phải giữ nguyên bộ lọc trên URL
    await page.reload();
    await expect(page).toHaveURL(/sort=jobs/);
    await expect
      .poll(() => new URL(page.url()).searchParams.getAll('industries'))
      .toContain(selectedIndustry);

    await listPage.resetFilters();
    await expect(page).toHaveURL(/\/companies$/);
  });

  test('E2 @full: autocomplete gợi ý nhanh khi gõ tên công ty', async ({ page }) => {
    const listPage = new CompanyListPage(page);
    await listPage.goto();

    const suggestPromise = page.waitForResponse((res) =>
      res.url().includes('/api/v1/companies/suggest')
    );
    await listPage.searchInput.fill('fp');
    await suggestPromise;

    await expect(page.getByText('Gợi ý doanh nghiệp')).toBeVisible();
    await expect(page.getByRole('button', { name: /FPT Software/i })).toBeVisible();
    await page.getByRole('button', { name: /FPT Software/i }).click();
    await expect(page).toHaveURL(/search=FPT\+Software|search=FPT%20Software/);
  });

  test('E3 @full: khách truy cập trực tiếp hồ sơ công ty PENDING thấy trạng thái không tìm thấy', async ({
    page,
  }) => {
    const pendingCompany = TEST_COMPANIES.find((c) => c.verificationStatus === 'PENDING')!;
    const detailPage = new CompanyDetailPage(page);
    await detailPage.goto(pendingCompany.companyId);

    await expect(page.getByText('Không tìm thấy thông tin công ty')).toBeVisible();
  });

  test('E4 @smoke: ứng viên theo dõi và hủy theo dõi công ty', async ({ browser }) => {
    const approved = await getFirstApprovedCompany();
    const seekerSession = await createUserSession(browser, 'JOB_SEEKER');
    try {
      const detailPage = new CompanyDetailPage(seekerSession.page);
      await detailPage.goto(approved.companyId);

      const followResponsePromise = seekerSession.page.waitForResponse(
        (res) =>
          res.url().includes(`/api/v1/companies/${approved.companyId}/follow`) &&
          res.request().method() === 'POST'
      );
      await detailPage.followButton.click();
      const followResponse = await followResponsePromise;
      expect(followResponse.ok()).toBeTruthy();
      await expect(detailPage.followingButton).toBeVisible();

      await seekerSession.page.goto('/companies/following');
      await expect(seekerSession.page.getByText(approved.companyName)).toBeVisible();

      await detailPage.goto(approved.companyId);
      const unfollowResponsePromise = seekerSession.page.waitForResponse(
        (res) =>
          res.url().includes(`/api/v1/companies/${approved.companyId}/follow`) &&
          res.request().method() === 'DELETE'
      );
      await detailPage.followingButton.click();
      const unfollowResponse = await unfollowResponsePromise;
      expect(unfollowResponse.ok()).toBeTruthy();
      await expect(detailPage.followButton).toBeVisible();
    } finally {
      await seekerSession.close();
    }
  });
});
