import type { Locator, Page } from '@playwright/test';

export class AdminCompanyApprovalPage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.getByPlaceholder(
      'Tìm kiếm theo tên công ty, mã số thuế, email, tỉnh thành...'
    );
    this.table = page.getByTestId('admin-company-table');
  }

  async goto(status?: string) {
    await this.page.goto(status ? `/companies?status=${status}` : '/companies');
  }

  async filterStatus(prefix: 'Tất cả' | 'Chờ xác thực' | 'Đã xác thực' | 'Từ chối') {
    await this.page.getByRole('button', { name: new RegExp(`^${prefix}`) }).click();
  }

  async searchByKeyword(keyword: string) {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes('/api/v1/companies/admin') &&
        res.url().includes(`search=${encodeURIComponent(keyword)}`)
    );
    await this.searchInput.fill(keyword);
    await responsePromise;
  }
}
