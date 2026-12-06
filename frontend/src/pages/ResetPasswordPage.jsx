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
      eyebrow="Đặt lại mật khẩu mới"
      headline="Thiết lập mật khẩu mạnh để bảo vệ tài khoản của bạn"
      bullets={[
        'Sử dụng ít nhất 8 ký tự kết hợp chữ hoa, chữ thường và số',
        'Đăng nhập lại ngay sau khi cập nhật mật khẩu thành công',
        'Tiếp tục theo dõi tiến trình phỏng vấn và tin tuyển dụng đã lưu',
      ]}
    >
      <ResetPasswordForm email={email} resetToken={resetToken} />
    </AuthSplitLayout>
  );
}

export default ResetPasswordPage;
