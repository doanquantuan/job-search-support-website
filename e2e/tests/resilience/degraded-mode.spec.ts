import { test, expect } from '@playwright/test';
import { CompanyListPage } from '../../pages/CompanyListPage.js';

test.describe('Resilience & Degraded Mode E2E', () => {
  test('E11 @full: hiển thị banner lỗi + nút Thử lại khi company-service trả 500 và phục hồi khi thử lại', async ({
    page,
  }) => {
    let failOnce = true;
    await page.route('**/api/v1/companies?**', async (route) => {
      if (failOnce) {
        failOnce = false;
        return route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'error', message: 'Internal Server Error' }),
        });
      }
      return route.continue();
    });

    const listPage = new CompanyListPage(page);
    await listPage.goto();

    const errorHeading = page.getByText('Không tải được danh sách công ty');
    await expect(errorHeading).toBeVisible();
    const retryBtn = errorHeading.locator('..').getByRole('button', { name: 'Thử lại' });
    await expect(retryBtn).toBeVisible();
    await retryBtn.click();
    await expect(listPage.cards.first()).toBeVisible();
  });
});
