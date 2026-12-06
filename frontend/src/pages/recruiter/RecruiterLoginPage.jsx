import React, { useEffect } from 'react';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { useAuthStore } from '@/store/useAuthStore';

export function RecruiterLoginPage() {
  const { user, logout } = useAuthStore();

  // Đăng xuất tài khoản ứng viên nếu đang đăng nhập khi truy cập cổng đăng nhập tuyển dụng
  useEffect(() => {
    if (user && user.role === 'JOB_SEEKER') {
      logout();
    }
  }, [user, logout]);

  return (
    <AuthSplitLayout
      eyebrow="Cổng Nhà tuyển dụng Jobloria"
      headline="Đăng tin chuẩn xác và quản lý hồ sơ ứng viên tập trung"
      bullets={[
        'Quản lý tin tuyển dụng và lọc hồ sơ ứng viên theo từng giai đoạn ATS',
        'Nhận thông báo thời gian thực khi có ứng viên nộp hồ sơ mới',
        'Xây dựng hồ sơ doanh nghiệp đã xác thực, tăng độ tin cậy tuyển dụng',
      ]}
      showcaseTitle="Senior Backend Engineer (Go)"
      showcaseMeta="12 hồ sơ ứng tuyển · 4 ứng viên vòng phỏng vấn"
      showcaseStatus="INTERVIEW"
    >
      <LoginForm mode="recruiter" />
    </AuthSplitLayout>
  );
}

export default RecruiterLoginPage;
