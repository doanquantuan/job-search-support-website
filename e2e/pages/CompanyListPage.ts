import type { Locator, Page } from '@playwright/test';

const isCompanyListResponse = (url: string) =>
  url.includes('/api/v1/companies') &&
  !url.includes('/suggest') &&
  !url.includes('/filters');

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
    const responsePromise = this.page.waitForResponse((res) => isCompanyListResponse(res.url()));
    await this.searchButton.click();
    await responsePromise;
  }

  async selectSort(label: string) {
    await this.sortButton.click();
    const responsePromise = this.page.waitForResponse((res) => isCompanyListResponse(res.url()));
    await this.page.getByRole('option', { name: label }).click();
    await responsePromise;
  }

  private async ensureSidebarFiltersVisible() {
    await this.sortButton.waitFor({ state: 'visible' });
    const mobileFilterButton = this.page.getByRole('button', { name: 'Bộ lọc', exact: true });
    if (await mobileFilterButton.isVisible()) {
      const visibleFilterHeading = this.page
        .getByRole('heading', { name: 'Bộ lọc công ty' })
        .locator('visible=true');
      if ((await visibleFilterHeading.count()) === 0) {
        await mobileFilterButton.click();
        await visibleFilterHeading.first().waitFor({ state: 'visible' });
      }
    }
  }

  async toggleFilterCheckbox(label: string) {
    await this.ensureSidebarFiltersVisible();
    const responsePromise = this.page.waitForResponse((res) => isCompanyListResponse(res.url()));
    await this.page.getByLabel(label).locator('visible=true').first().click();
    await responsePromise;
  }

  async toggleFirstIndustryCheckbox(): Promise<string> {
    await this.ensureSidebarFiltersVisible();
    const visibleSidebar = this.page
      .locator('section[aria-label="Bộ lọc công ty"]')
      .locator('visible=true')
      .first();
    const industryHeading = visibleSidebar.getByRole('heading', { name: 'Lĩnh vực hoạt động' });
    await industryHeading.waitFor({ state: 'visible' });
    const firstIndustryLabel = industryHeading.locator('..').locator('label').first();
    await firstIndustryLabel.waitFor({ state: 'visible' });
    const labelText = (await firstIndustryLabel.innerText()).trim();

    const responsePromise = this.page.waitForResponse((res) => isCompanyListResponse(res.url()));
    await firstIndustryLabel.click();
    await responsePromise;
    return labelText;
  }

  async resetFilters() {
    await this.ensureSidebarFiltersVisible();
    const sidebarReset = this.page
      .locator('section[aria-label="Bộ lọc công ty"]')
      .locator('visible=true')
      .getByRole('button', { name: 'Xóa lọc' });
    const sidebarResetVisible = await sidebarReset
      .waitFor({ state: 'visible', timeout: 3000 })
      .then(() => true)
      .catch(() => false);
    if (sidebarResetVisible) {
      await sidebarReset.click();
      return;
    }
    await this.page
      .getByRole('button', { name: /Xóa lọc|Xóa tất cả bộ lọc/i })
      .locator('visible=true')
      .first()
      .click();
  }
}
