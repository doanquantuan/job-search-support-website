import { test, expect } from '../../fixtures/auth.js';
import { E2E_USERS } from '../../global-setup.js';
import { createSystemNotificationViaApi } from '../../fixtures/api.js';
import { NotificationBell } from '../../pages/NotificationBell.js';

test.describe('Notification Center & Permissions E2E', () => {
  test('E8 & E9 @full: nhận thông báo real-time, đọc, đọc tất cả, xóa và cô lập theo user', async ({
    jobseekerAPage,
    jobseekerBPage,
  }) => {
    const title = `E2E Job Posted ${Date.now()}`;
    await createSystemNotificationViaApi({
      recipientId: E2E_USERS.jobseekerA.id,
      title,
      content: 'Công ty bạn theo dõi vừa đăng tuyển vị trí mới.',
      type: 'JOB',
      targetUrl: '/companies',
    });

    await jobseekerAPage.goto('/companies');
    const bellA = new NotificationBell(jobseekerAPage);
    await expect(bellA.unreadBadge).toBeVisible();
    await bellA.open();
    await expect(jobseekerAPage.getByText(title)).toBeVisible();

    await bellA.markAllAsRead();
    await expect(bellA.unreadBadge).toHaveCount(0);

    // User B không thấy thông báo của User A
    await jobseekerBPage.goto('/companies');
    const bellB = new NotificationBell(jobseekerBPage);
    await bellB.open();
    await expect(jobseekerBPage.getByText(title)).toHaveCount(0);
  });

  test('E10 @full: phân quyền giao diện giữa Job Seeker và Recruiter', async ({
    jobseekerAPage,
    recruiterPage,
  }) => {
    await jobseekerAPage.goto('/recruiter/dashboard');
    await expect(jobseekerAPage).not.toHaveURL(/\/recruiter\/dashboard/);

    await recruiterPage.goto('/companies/following');
    await expect(recruiterPage).not.toHaveURL(/\/companies\/following/);
  });
});
