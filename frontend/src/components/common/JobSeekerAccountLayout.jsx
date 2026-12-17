import React from 'react';
import { AppHeader } from '@/components/common/AppHeader';
import { AppFooter } from '@/components/common/AppFooter';
import { ProfileSidebar } from '@/components/common/ProfileSidebar';

/**
 * Khung trang tài khoản Ứng viên (Hồ sơ, CV, Việc làm đã ứng tuyển, Việc làm đã lưu,
 * Công ty theo dõi, Thông báo việc làm) đồng bộ khung 1200px với Trang chủ.
 */
export const JobSeekerAccountLayout = ({
  profileData = null,
  cvCount = null,
  children,
}) => {
  return (
    <div className="min-h-screen bg-[#F4F7F9] text-[#152329] flex flex-col font-sans">
      <AppHeader />

      <main className="flex-1 max-w-[1384px] w-full mx-auto px-4 sm:px-6 py-7">
        <div className="flex flex-col lg:flex-row items-start gap-6">
          <div className="w-full lg:w-[280px] shrink-0 lg:sticky lg:top-20">
            <ProfileSidebar profileData={profileData} cvCount={cvCount} />
          </div>

          <div className="flex-1 min-w-0 w-full space-y-6">{children}</div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
};

export default JobSeekerAccountLayout;
