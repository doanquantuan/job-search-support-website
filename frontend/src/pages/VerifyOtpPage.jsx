import { useLocation, Navigate } from 'react-router-dom';
import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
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
    <AuthFormLayout>
      <OtpVerificationForm email={email} purpose={purpose} role={role} />
    </AuthFormLayout>
  );
}

export default VerifyOtpPage;
