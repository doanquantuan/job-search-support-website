import { useEffect } from 'react';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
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
    <AuthFormLayout className="recruiter-auth">
      <LoginForm mode="recruiter" />
    </AuthFormLayout>
  );
}

export default RecruiterLoginPage;
