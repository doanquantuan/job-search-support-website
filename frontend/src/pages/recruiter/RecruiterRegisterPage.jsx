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
    <AuthSplitLayout variant="recruiter-register">
      <RecruiterRegisterForm />
    </AuthSplitLayout>
  );
};

export default RecruiterRegisterPage;
