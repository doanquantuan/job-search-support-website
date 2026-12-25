import type { Locator, Page } from '@playwright/test';

export class CompanyDetailPage {
  readonly page: Page;
  readonly followButton: Locator;
  readonly followingButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.followButton = page.getByRole('button', { name: /^Theo dõi$/i });
    this.followingButton = page.getByRole('button', { name: /Đang theo dõi/i });
  }

  async goto(companyId: string) {
    await this.page.goto(`/companies/${companyId}`);
  }
}
