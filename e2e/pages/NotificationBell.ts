import type { Locator, Page } from '@playwright/test';

export class NotificationBell {
  readonly page: Page;
  readonly bellButton: Locator;
  readonly unreadBadge: Locator;

  constructor(page: Page) {
    this.page = page;
    this.bellButton = page.getByTestId('notification-bell-button');
    this.unreadBadge = page.getByTestId('notification-unread-badge');
  }

  async open() {
    await this.bellButton.click();
  }

  async markAllAsRead() {
    await this.page.getByRole('button', { name: /Đọc tất cả|Đánh dấu tất cả/i }).click();
  }
}
