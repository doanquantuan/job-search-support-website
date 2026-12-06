import React from 'react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { RegisterForm } from '@/features/auth/components/RegisterForm';

export function RegisterPage() {
  return (
    <AuthSplitLayout
      eyebrow="Tài khoản ứng viên Jobloria"
      headline="Tạo hồ sơ kỹ sư, tải CV lên và ứng tuyển trực tiếp"
      bullets={[
        'Tiếp cận các vị trí CNTT có mức lương rõ ràng',
        'Theo dõi lịch sử cập nhật hồ sơ theo từng vòng duyệt',
        'Chủ động bật/tắt trạng thái tìm việc với nhà tuyển dụng',
      ]}
      showcaseTitle="Frontend Developer (React / TypeScript)"
      showcaseMeta="Hà Nội · Tại văn phòng"
      showcaseStatus="REVIEWING"
      showcaseHistory={[
        { status: 'APPLIED', timestamp: '24/11' },
        { status: 'VIEWED', timestamp: '25/11' },
        { status: 'REVIEWING', timestamp: '26/11' },
      ]}
    >
      <RegisterForm />
    </AuthSplitLayout>
  );
}

export default RegisterPage;
