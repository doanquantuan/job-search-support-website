import { useEffect } from 'react';
import { RecruiterRegisterForm } from '@/features/recruiter/components/RecruiterRegisterForm';
import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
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
    <AuthFormLayout className="recruiter-auth">
      <RecruiterRegisterForm />
    </AuthFormLayout>
  );
};

export default RecruiterRegisterPage;
