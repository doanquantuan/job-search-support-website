import { useLocation, Navigate } from 'react-router-dom';
import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
import { ResetPasswordForm } from '@/features/auth/components/ResetPasswordForm';

export function ResetPasswordPage() {
  const location = useLocation();

  const email = location.state?.email;
  const resetToken = location.state?.resetToken;

  if (!resetToken) {
    return <Navigate to="/forgot-password" replace />;
  }

  return (
    <AuthFormLayout>
      <ResetPasswordForm email={email} resetToken={resetToken} />
    </AuthFormLayout>
  );
}

export default ResetPasswordPage;
