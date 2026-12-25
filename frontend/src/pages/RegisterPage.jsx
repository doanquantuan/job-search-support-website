import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export function RegisterPage() {
  return (
    <AuthFormLayout>
      <RegisterForm />
    </AuthFormLayout>
  );
}

export default RegisterPage;
