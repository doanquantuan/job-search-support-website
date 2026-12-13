import React from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { OtpVerificationForm } from '@/features/auth/components/OtpVerificationForm';

export function VerifyOtpPage() {
  const location = useLocation();

  const email = location.state?.email;
  const purpose = location.state?.purpose || 'REGISTER';
  const role = location.state?.role || 'JOB_SEEKER';

  if (!email) {
    return (
      <Navigate
        to={
          purpose === 'RESET_PASSWORD'
            ? '/forgot-password'
            : role === 'RECRUITER'
            ? '/recruiter/register'
            : '/register'
        }
        replace
      />
    );
  }

  return (
    <AuthSplitLayout
      variant={role === 'RECRUITER' && purpose === 'REGISTER' ? 'recruiter-register' : 'recovery'}
      headline={
        purpose === 'RESET_PASSWORD'
          ? 'Xác thực mã OTP để đặt lại mật khẩu an toàn'
          : 'Xác thực email để kích hoạt tài khoản của bạn'
      }
      lead="Mã xác thực 6 chữ số được gửi trực tiếp về hộp thư đã đăng ký nhằm đảm bảo mọi thông báo và dữ liệu hồ sơ luôn chính xác."
      panelTitle="Xác thực bảo mật hai bước"
      panelTag={role === 'RECRUITER' ? 'Doanh nghiệp' : 'Ứng viên'}
    >
      <OtpVerificationForm email={email} purpose={purpose} role={role} />
    </AuthSplitLayout>
  );
}

export default VerifyOtpPage;
