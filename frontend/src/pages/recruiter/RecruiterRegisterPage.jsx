import React, { useEffect } from 'react';
import { RecruiterRegisterForm } from '@/features/recruiter/components/RecruiterRegisterForm';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { useAuthStore } from '@/store/useAuthStore';

export const RecruiterRegisterPage = () => {
  const { user, logout } = useAuthStore();

  // Đăng xuất tài khoản ứng viên nếu đang đăng nhập khi truy cập cổng đăng ký tuyển dụng
  useEffect(() => {
    if (user && user.role === 'JOB_SEEKER') {
      logout();
    }
  }, [user, logout]);

  return (
    <AuthSplitLayout
      eyebrow="Cổng Nhà tuyển dụng Jobloria"
      headline="Khởi tạo tài khoản doanh nghiệp và bắt đầu tuyển dụng"
      bullets={[
        'Đăng ký nhanh và xác thực giấy phép kinh doanh minh bạch',
        'Công cụ quản lý ứng viên ATS tinh gọn cho đội ngũ HR',
        'Theo dõi báo cáo hiệu suất tin đăng và tỷ lệ chuyển đổi trực quan',
      ]}
      showcaseTitle="Frontend Tech Lead (React / TypeScript)"
      showcaseMeta="Hồ sơ doanh nghiệp đã xác thực · Đang mở tuyển"
      showcaseStatus="REVIEWING"
    >
      <RecruiterRegisterForm />
    </AuthSplitLayout>
  );
};

export default RecruiterRegisterPage;
