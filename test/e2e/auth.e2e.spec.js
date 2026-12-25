import { test, expect } from '@playwright/test';

test.describe('Auth E2E Flow', () => {
  test('E2E-01: Điền form đăng nhập và bấm submit', async ({ page }) => {
    await page.route('**/api/**/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'Đăng nhập thành công',
          data: {
            user: { id: 'u1', email: 'test@example.com', fullName: 'Test User', role: 'JOB_SEEKER' },
            accessToken: 'mock-access-token',
          },
        }),
      });
    });

    await page.goto('/login');
    await page.locator('input[type="email"], input[name="email"]').first().fill('test@example.com');
    await page.locator('input[type="password"], input[name="password"]').first().fill('Password123!');
    await page.locator('button[type="submit"]').first().click();

    await expect(page).not.toHaveURL(/\/error/);
  });

  test('E2E-02: Điền form đăng ký và bấm submit', async ({ page }) => {
    await page.route('**/api/**/auth/register', async (route) => {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'Đăng ký tài khoản thành công',
          data: { id: 'u2', email: 'newuser@example.com', fullName: 'New User', isVerified: false },
        }),
      });
    });

    await page.goto('/register');
    const nameInput = page.locator('input[name="fullName"], input[name="name"], input[placeholder*="Họ"], input[placeholder*="tên"]').first();
    if (await nameInput.isVisible()) {
      await nameInput.fill('New User');
    }
    await page.locator('input[type="email"], input[name="email"]').first().fill('newuser@example.com');
    await page.locator('input[type="password"], input[name="password"]').first().fill('Password123!');
    await page.locator('button[type="submit"]').first().click();

    await expect(page).not.toHaveURL(/\/error/);
  });

  test('E2E-03: Chuyển qua lại giữa trang đăng nhập và đăng ký', async ({ page }) => {
    await page.goto('/login');

    const registerLink = page.locator('a[href*="register"]').first();
    await expect(registerLink).toBeVisible();
    await registerLink.click();
    await expect(page).toHaveURL(/\/register/);

    const loginLink = page.locator('a[href*="login"]').first();
    await expect(loginLink).toBeVisible();
    await loginLink.click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('E2E-04: Truy cập trang quên mật khẩu', async ({ page }) => {
    await page.goto('/forgot-password');

    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });
});
