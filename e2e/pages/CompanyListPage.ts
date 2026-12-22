import type { Locator, Page } from '@playwright/test';

export class CompanyListPage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly cards: Locator;
  readonly sortButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.getByPlaceholder('Nhập tên công ty hoặc lĩnh vực hoạt động...');
    this.searchButton = page.getByRole('button', { name: 'Tìm công ty' });
    this.cards = page.getByTestId('company-card');
    this.sortButton = page.getByRole('button', { name: 'Sắp xếp công ty' });
  }

  async goto(query = '') {
    await this.page.goto(`/companies${query}`);
  }

  async search(keyword: string) {
    await this.searchInput.fill(keyword);
    const responsePromise = this.page.waitForResponse(
      (res) => res.url().includes('/api/v1/companies') && !res.url().includes('/suggest')
    );
    await this.searchButton.click();
    await responsePromise;
  }

  async selectSort(label: string) {
    await this.sortButton.click();
    const responsePromise = this.page.waitForResponse(
      (res) => res.url().includes('/api/v1/companies') && !res.url().includes('/suggest')
    );
    await this.page.getByRole('option', { name: label }).click();
    await responsePromise;
  }

  private async ensureSidebarFiltersVisible() {
    const mobileFilterButton = this.page.getByRole('button', { name: 'Bộ lọc', exact: true });
    if (await mobileFilterButton.isVisible()) {
      const visibleFilterHeading = this.page
        .getByRole('heading', { name: 'Bộ lọc công ty' })
        .locator('visible=true');
      if ((await visibleFilterHeading.count()) === 0) {
        await mobileFilterButton.click();
      }
    }
  }

  async toggleFilterCheckbox(label: string) {
    await this.ensureSidebarFiltersVisible();
    const responsePromise = this.page.waitForResponse(
      (res) => res.url().includes('/api/v1/companies') && !res.url().includes('/suggest')
    );
    await this.page.getByLabel(label).locator('visible=true').first().click();
    await responsePromise;
  }

  async resetFilters() {
    const emptyReset = this.page.getByRole('button', { name: 'Xóa tất cả bộ lọc' });
    if (await emptyReset.isVisible()) {
      await emptyReset.click();
      return;
    }
    await this.ensureSidebarFiltersVisible();
    await this.page.getByRole('button', { name: /Xóa lọc|Xóa tất cả bộ lọc/i }).locator('visible=true').first().click();
  }
}
