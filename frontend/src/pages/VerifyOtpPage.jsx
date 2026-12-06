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
      eyebrow="Xác thực bảo mật tài khoản"
      headline="Xác nhận mã OTP để bảo vệ hồ sơ và dữ liệu cá nhân của bạn"
      bullets={[
        'Mã OTP gồm 6 chữ số được gửi trực tiếp về hộp thư của bạn',
        'Đảm bảo mọi thông báo phỏng vấn đến đúng địa chỉ email',
        'Hoàn tất kích hoạt tài khoản chỉ trong vài giây',
      ]}
    >
      <OtpVerificationForm email={email} purpose={purpose} role={role} />
    </AuthSplitLayout>
  );
}

export default VerifyOtpPage;
