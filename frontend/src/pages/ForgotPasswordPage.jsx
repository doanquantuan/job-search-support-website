import React from 'react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';

export function ForgotPasswordPage() {
  return (
    <AuthSplitLayout
      eyebrow="Khôi phục tài khoản Jobloria"
      headline="Lấy lại quyền truy cập hồ sơ và đơn ứng tuyển an toàn"
      bullets={[
        'Gửi mã xác thực OTP một lần qua email đã đăng ký',
        'Toàn bộ CV và lịch sử ứng tuyển của bạn được giữ nguyên',
        'Đặt lại mật khẩu mới nhanh chóng, bảo mật chuẩn hiện đại',
      ]}
    >
      <ForgotPasswordForm />
    </AuthSplitLayout>
  );
}

export default ForgotPasswordPage;
