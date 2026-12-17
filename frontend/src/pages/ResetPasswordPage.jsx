import React from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';

export function ResetPasswordPage() {
  const location = useLocation();

  const email = location.state?.email;
  const resetToken = location.state?.resetToken;

  if (!resetToken) {
    return <Navigate to="/forgot-password" replace />;
  }

  return (
    <AuthSplitLayout
      variant="recovery"
      headline="Thiết lập mật khẩu mới để bảo vệ tài khoản của bạn"
      lead="Sử dụng mật khẩu kết hợp chữ hoa, chữ thường, chữ số và ký tự đặc biệt trước khi đăng nhập trở lại hệ thống."
      panelTitle="Hoàn tất khôi phục mật khẩu"
      panelTag="Bảo mật tài khoản"
    >
      <ResetPasswordForm email={email} resetToken={resetToken} />
    </AuthSplitLayout>
  );
}

export default ResetPasswordPage;
