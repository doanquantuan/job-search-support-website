import React from 'react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export function RegisterPage() {
  return (
    <AuthSplitLayout variant="candidate-register">
      <RegisterForm />
    </AuthSplitLayout>
  );
}

export default RegisterPage;
