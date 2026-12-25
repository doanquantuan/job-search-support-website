import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
import { LoginForm } from '@/features/auth/components/LoginForm';

export function LoginPage() {
  return (
    <AuthFormLayout>
      <LoginForm mode="candidate" />
    </AuthFormLayout>
  );
}

export default LoginPage;
