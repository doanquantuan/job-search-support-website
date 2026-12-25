import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';

export function ForgotPasswordPage() {
  return (
    <AuthFormLayout>
      <ForgotPasswordForm />
    </AuthFormLayout>
  );
}

export default ForgotPasswordPage;
