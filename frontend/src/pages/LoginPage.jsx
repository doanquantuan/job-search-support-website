import React from 'react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { LoginForm } from '@/features/auth/components/LoginForm';

export function LoginPage() {
  return (
    <AuthSplitLayout>
      <LoginForm mode="candidate" />
    </AuthSplitLayout>
  );
}

export default LoginPage;
