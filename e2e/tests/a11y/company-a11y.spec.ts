import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { CompanyListPage } from '../../pages/CompanyListPage.js';

test.describe('Accessibility E2E', () => {
  test('E12 @full: điều hướng bàn phím và kiểm tra axe-core trang danh sách công ty', async ({
    page,
  }) => {
    const listPage = new CompanyListPage(page);
    await listPage.goto();

    await expect(listPage.searchInput).toBeVisible();
    await listPage.searchInput.focus();
    await expect(listPage.searchInput).toBeFocused();
    await page.keyboard.press('Tab');

    const accessibilityResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    const criticalViolations = accessibilityResults.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );
    expect(criticalViolations).toEqual([]);
  });
});
