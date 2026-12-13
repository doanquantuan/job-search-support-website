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
    <AuthSplitLayout variant="recruiter-login">
      <LoginForm mode="recruiter" />
    </AuthSplitLayout>
  );
}

export default RecruiterLoginPage;
