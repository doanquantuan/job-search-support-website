import type { Locator, Page } from '@playwright/test';

const STATUS_LABEL_TO_VALUE = {
  'Tất cả': 'ALL',
  'Chờ xác thực': 'PENDING',
  'Đã xác thực': 'APPROVED',
  'Từ chối': 'REJECTED',
} as const;

export class AdminCompanyApprovalPage {
  readonly page: Page;
  readonly searchInput: Locator;
  readonly statusSelect: Locator;
  readonly table: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchInput = page.getByPlaceholder('Tìm theo tên, MST, email, tỉnh thành...');
    this.statusSelect = page.getByLabel('Lọc theo trạng thái xác thực');
    this.table = page.getByTestId('admin-company-table');
  }

  async goto(status?: string) {
    await this.page.goto(status ? `/companies?status=${status}` : '/companies');
  }

  async filterStatus(prefix: 'Tất cả' | 'Chờ xác thực' | 'Đã xác thực' | 'Từ chối') {
    await this.statusSelect.selectOption(STATUS_LABEL_TO_VALUE[prefix]);
  }

  async searchByKeyword(keyword: string) {
    const responsePromise = this.page.waitForResponse(
      (res) =>
        res.url().includes('/api/v1/companies/admin') &&
        res.url().includes(`search=${encodeURIComponent(keyword)}`)
    );
    await this.searchInput.fill(keyword);
    await this.searchInput.press('Enter');
    await responsePromise;
  }
}
