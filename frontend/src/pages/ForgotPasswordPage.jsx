import React from 'react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { ForgotPasswordForm } from '@/features/auth/components/ForgotPasswordForm';

export function ForgotPasswordPage() {
  return (
    <AuthSplitLayout variant="recovery">
      <ForgotPasswordForm />
    </AuthSplitLayout>
  );
}

export default ForgotPasswordPage;
