import React, { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Loader2, AlertCircle } from 'lucide-react';

import { authApi } from '@/features/auth/services/authApi';
import { FormInput } from '@/features/auth/components/common/FormInput';
import { PasswordInput } from '@/features/auth/components/common/PasswordInput';
import { PasswordStrengthSection } from '@/features/auth/components/common/PasswordStrengthSection';
import { FieldError } from '@/features/auth/components/common/FieldError';

const recruiterRegisterSchema = z
  .object({
    fullName: z
      .string()
      .min(1, 'Họ và tên là bắt buộc')
      .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
      .max(100, 'Họ và tên tối đa 100 ký tự'),
    email: z
      .string()
      .min(1, 'Email công việc là bắt buộc')
      .trim()
      .email('Vui lòng nhập email đúng định dạng'),
    password: z
      .string()
      .min(1, 'Mật khẩu là bắt buộc')
      .refine(
        (val) =>
          val.length >= 8 &&
          /[a-z]/.test(val) &&
          /[A-Z]/.test(val) &&
          /[0-9]/.test(val) &&
          /[^A-Za-z0-9]/.test(val),
        { message: 'Mật khẩu chưa đáp ứng đủ điều kiện bảo mật' }
      ),
    confirmPassword: z.string().min(1, 'Xác nhận mật khẩu là bắt buộc'),
    termsAgreed: z.literal(true, {
      errorMap: () => ({ message: 'Bạn cần đồng ý với điều khoản sử dụng' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export function RecruiterRegisterForm() {
  const navigate = useNavigate();
  const formId = useId();

  const [serverError409, setServerError409] = useState(false);
  const [toast, setToast] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(recruiterRegisterSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      termsAgreed: true,
    },
    mode: 'onBlur',
  });

  const watchedPassword = watch('password');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const onSubmit = async (data) => {
    setServerError409(false);
    const trimmedEmail = data.email?.trim().toLowerCase();
    const trimmedFullName = data.fullName?.trim();

    try {
      await authApi.register({
        fullName: trimmedFullName,
        email: trimmedEmail,
        password: data.password,
        role: 'RECRUITER',
      });

      navigate('/verify-otp', {
        state: {
          email: trimmedEmail,
          purpose: 'REGISTER',
          role: 'RECRUITER',
        },
      });
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setServerError409(true);
        return;
      }
      if (status === 400 || status === 422) {
        showToast(err.response?.data?.message || 'Dữ liệu không hợp lệ, vui lòng kiểm tra lại.');
        return;
      }
      showToast('Có lỗi xảy ra, vui lòng thử lại sau.');
    }
  };

  return (
    <div className="w-full py-1">
      {/* Header */}
      <div className="space-y-1.5 mb-6">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-[#005F78]">
          Dành cho Nhà tuyển dụng
        </p>
        <h1 className="text-[24px] leading-[30px] font-bold tracking-tight text-[#152329]">
          Đăng ký tài khoản doanh nghiệp
        </h1>
        <p className="text-[13px] text-[#6A7C85] leading-relaxed">
          Sau khi xác thực email và đăng nhập, bạn sẽ hoàn tất xác thực thông tin công ty.
        </p>
      </div>

      {/* Lỗi 409 */}
      <AnimatePresence>
        {serverError409 && (
          <motion.div
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            className="mb-4 p-3 rounded-[4px] bg-[#F7FAFB] border border-[#E5E9F0] border-l-[3px] border-l-[#C83E2B] text-[13px] text-[#152329] flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 text-[#C83E2B] shrink-0" />
            <span>
              Email này đã được đăng ký.{' '}
              <Link to="/recruiter/login" className="text-[#005F78] hover:text-[#D98218] underline font-semibold">
                Đăng nhập ngay
              </Link>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Họ và tên */}
        <div className="space-y-1.5">
          <label htmlFor="fullName" className="block text-[13px] font-semibold text-[#152329]">
            Họ và tên
          </label>
          <FormInput
            id="fullName"
            type="text"
            placeholder="Nguyễn Văn A"
            autoComplete="name"
            disabled={isSubmitting}
            error={!!errors.fullName}
            {...register('fullName')}
          />
          <FieldError message={errors.fullName?.message} id="fullName-error" />
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-[13px] font-semibold text-[#152329]">
            Email công việc
          </label>
          <FormInput
            id="email"
            type="email"
            placeholder="hr@company.com"
            autoComplete="email"
            disabled={isSubmitting}
            error={!!errors.email}
            {...register('email')}
          />
          <FieldError message={errors.email?.message} id="email-error" />
        </div>

        {/* Mật khẩu */}
        <div className="space-y-1.5">
          <label htmlFor="password" className="block text-[13px] font-semibold text-[#152329]">
            Mật khẩu
          </label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            disabled={isSubmitting}
            error={!!errors.password}
            {...register('password')}
          />
          <PasswordStrengthSection password={watchedPassword} />
          <FieldError message={errors.password?.message} id="password-error" />
        </div>

        {/* Xác nhận mật khẩu */}
        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="block text-[13px] font-semibold text-[#152329]">
            Xác nhận mật khẩu
          </label>
          <PasswordInput
            id="confirmPassword"
            placeholder="Nhập lại mật khẩu"
            autoComplete="new-password"
            disabled={isSubmitting}
            error={!!errors.confirmPassword}
            {...register('confirmPassword')}
          />
          <FieldError message={errors.confirmPassword?.message} id="confirmPassword-error" />
        </div>

        {/* Điều khoản */}
        <div className="space-y-1 pt-0.5">
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5 w-4 h-4 rounded-[4px] border border-[#D5E2E7] accent-[#005F78] cursor-pointer"
              disabled={isSubmitting}
              {...register('termsAgreed')}
            />
            <span className="text-[13px] text-[#465860] leading-snug">
              Tôi đồng ý với{' '}
              <Link to="/terms" className="text-[#005F78] hover:text-[#D98218] font-medium hover:underline">
                Điều khoản sử dụng
              </Link>{' '}
              và{' '}
              <Link to="/privacy" className="text-[#005F78] hover:text-[#D98218] font-medium hover:underline">
                Chính sách bảo mật
              </Link>
            </span>
          </label>
          <FieldError message={errors.termsAgreed?.message} id="terms-error" />
        </div>

        {/* Submit */}
        <div className="pt-1">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-10 px-5 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-60 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Đang đăng ký...</span>
              </>
            ) : (
              'Đăng ký tài khoản'
            )}
          </button>
        </div>
      </form>

      {/* Footer Links */}
      <div className="pt-5 space-y-2.5 text-center text-[13px]">
        <p className="text-[#6A7C85]">
          Đã có tài khoản tuyển dụng?{' '}
          <Link to="/recruiter/login" className="text-[#005F78] hover:text-[#D98218] font-semibold hover:underline">
            Đăng nhập ngay
          </Link>
        </p>

        <div>
          <Link
            to="/recruiter"
            className="inline-flex items-center gap-1.5 text-[#6A7C85] hover:text-[#005F78] transition-colors font-medium text-[13px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại Cổng giải pháp tuyển dụng</span>
          </Link>
        </div>
      </div>

      {/* Inline Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-[4px] bg-[#003B4C] text-white text-[13px] font-medium shadow-float"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default RecruiterRegisterForm;
