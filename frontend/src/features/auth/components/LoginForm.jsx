import { useEffect, useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { GoogleOAuthProvider, useGoogleLogin, useGoogleOAuth } from '@react-oauth/google';
import { CircleAlert, Check, Loader2 } from 'lucide-react';

import { authApi, GITHUB_LOGIN_MODE } from '@/features/auth/services/authApi';
import { loginSchema } from '@/features/auth/schemas/loginSchema';
import { useAuthStore } from '@/store/useAuthStore';
import { FormInput } from './common/FormInput';
import { PasswordInput } from './common/PasswordInput';
import { FieldError } from './common/FieldError';
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from 'react-icons/fa';

const socialButtonClass = 'h-10 px-3 rounded-[4px] border border-[#D5E2E7] bg-white hover:border-[#005F78] hover:bg-[#FAFBFD] disabled:opacity-50 text-[13px] font-medium text-[#152329] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer';

function GoogleSignInButton({ disabled, loading, onStart, onSuccess, onError }) {
  const { scriptLoadedSuccessfully } = useGoogleOAuth();
  const login = useGoogleLogin({
    onSuccess: ({ access_token: token }) => onSuccess(token),
    onError,
    onNonOAuthError: onError,
    scope: 'email profile openid',
  });

  return (
    <button
      type="button"
      disabled={disabled || !scriptLoadedSuccessfully}
      onClick={() => {
        onStart();
        login();
      }}
      className={socialButtonClass}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#005F78]" />
      ) : (
        <FcGoogle className="h-4 w-4 shrink-0" />
      )}
      <span>Google</span>
    </button>
  );
}

export function LoginForm({ mode = 'candidate', githubPending = false }) {
  const navigate = useNavigate();
  const location = useLocation();
  const formId = useId();

  const isRecruiter = mode === 'recruiter' || location.pathname.startsWith('/recruiter');

  const [error, setError] = useState(location.state?.githubError || '');
  const [success, setSuccess] = useState('');
  const [unverifiedEmail, setUnverifiedEmail] = useState('');
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [oauthProvider, setOauthProvider] = useState('');

  const loginSuccess = useAuthStore((state) => state.loginSuccess);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
    mode: 'onBlur',
  });

  const onSubmit = async (data) => {
    if (githubPending) return;
    setError('');
    setSuccess('');
    setUnverifiedEmail('');
    const trimmedEmail = data.email.trim();
    try {
      const expectedRole = isRecruiter ? 'RECRUITER' : 'JOB_SEEKER';
      const response = await authApi.login({
        email: trimmedEmail,
        password: data.password,
        expectedRole,
      });

      const { user, accessToken } = response.data;

      if (!isRecruiter && user.role === 'RECRUITER') {
        setError(
          <span>
            Tài khoản này là <strong>Nhà tuyển dụng</strong>. Vui lòng chuyển sang{' '}
            <Link to="/recruiter/login" className="underline font-semibold text-[#005F78] hover:text-[#004457]">
              Cổng đăng nhập Nhà tuyển dụng
            </Link>!
          </span>
        );
        return;
      }

      if (isRecruiter && user.role === 'JOB_SEEKER') {
        setError(
          <span>
            Tài khoản này là <strong>Người tìm việc</strong>. Vui lòng chuyển sang{' '}
            <Link to="/login" className="underline font-semibold text-[#005F78] hover:text-[#004457]">
              Cổng đăng nhập Người tìm việc
            </Link>!
          </span>
        );
        return;
      }

      loginSuccess(user, accessToken);
      setSuccess(`Đăng nhập thành công! Chào mừng ${user.fullName || user.email}`);
      setTimeout(() => {
        if (user?.role === 'RECRUITER' || isRecruiter) {
          navigate('/recruiter');
        } else {
          navigate('/');
        }
      }, 700);
    } catch (err) {
      const message =
        err.response?.data?.message || 'Email hoặc mật khẩu không chính xác';
      const isNotVerified =
        err.response?.data?.code === 'ACCOUNT_NOT_VERIFIED' ||
        message.includes('chưa được xác thực');

      if (isNotVerified) {
        setUnverifiedEmail(trimmedEmail);
        setError(message);
      } else if (err.response?.status === 403 || message.includes('Nhà tuyển dụng') || message.includes('Người tìm việc')) {
        const targetLink = isRecruiter ? '/login' : '/recruiter/login';
        const targetText = isRecruiter ? 'Cổng Người tìm việc' : 'Cổng Nhà tuyển dụng';
        setError(
          <span>
            {message}{' '}
            <Link to={targetLink} className="underline font-semibold text-[#005F78] hover:text-[#004457]">
              [Chuyển sang {targetText}]
            </Link>
          </span>
        );
      } else {
        setError(message);
      }
    }
  };

  const handleVerifyNow = async () => {
    if (!unverifiedEmail || isResendingOtp) return;
    setIsResendingOtp(true);
    try {
      await authApi.resendOtp({
        email: unverifiedEmail,
        purpose: 'REGISTER',
      });
      navigate('/verify-otp', {
        state: {
          email: unverifiedEmail,
          purpose: 'REGISTER',
          role: isRecruiter ? 'RECRUITER' : 'JOB_SEEKER',
        },
      });
    } catch (err) {
      setUnverifiedEmail('');
      setError(err.response?.data?.message || 'Không thể gửi email xác thực. Vui lòng thử lại!');
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleOAuthSuccess = async (provider, token) => {
    setError('');
    setSuccess('');
    setUnverifiedEmail('');
    try {
      const expectedRole = isRecruiter ? 'RECRUITER' : 'JOB_SEEKER';
      const response = await authApi.oauthLogin({
        provider: provider.toUpperCase(),
        token,
        role: expectedRole,
      });
      const { user, accessToken } = response.data;

      if (!isRecruiter && user.role === 'RECRUITER') {
        setError(
          <span>
            Tài khoản {provider} này đã đăng ký vai trò <strong>Nhà tuyển dụng</strong>. Vui lòng chuyển sang{' '}
            <Link to="/recruiter/login" className="underline font-semibold text-[#005F78] hover:text-[#004457]">
              Cổng đăng nhập Nhà tuyển dụng
            </Link>!
          </span>
        );
        return;
      }

      if (isRecruiter && user.role === 'JOB_SEEKER') {
        setError(
          <span>
            Tài khoản {provider} này đã đăng ký vai trò <strong>Người tìm việc</strong>. Vui lòng chuyển sang{' '}
            <Link to="/login" className="underline font-semibold text-[#005F78] hover:text-[#004457]">
              Cổng đăng nhập Người tìm việc
            </Link>!
          </span>
        );
        return;
      }

      loginSuccess(user, accessToken);
      setSuccess(`Đăng nhập bằng ${provider} thành công! Chào mừng ${user.fullName || user.email}`);
      setTimeout(() => {
        if (user?.role === 'RECRUITER' || isRecruiter) {
          navigate('/recruiter');
        } else {
          navigate('/');
        }
      }, 700);
    } catch (err) {
      const message =
        err.response?.data?.message || `Đăng nhập bằng ${provider} thất bại. Vui lòng thử lại!`;

      if (err.response?.status === 403 || message.includes('Nhà tuyển dụng') || message.includes('Người tìm việc')) {
        const targetLink = isRecruiter ? '/login' : '/recruiter/login';
        const targetText = isRecruiter ? 'Cổng Người tìm việc' : 'Cổng Nhà tuyển dụng';
        setError(
          <span>
            {message}{' '}
            <Link to={targetLink} className="underline font-semibold text-[#005F78] hover:text-[#004457]">
              [Chuyển sang {targetText}]
            </Link>
          </span>
        );
      } else {
        setError(message);
      }
    } finally {
      setIsOAuthLoading(false);
      setOauthProvider('');
    }
  };

  const googleClientId = window.jobloriaGoogleClientId || import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const [githubOrigin, setGithubOrigin] = useState(null);
  const githubEnabled = Boolean(githubOrigin) || githubPending;
  const githubLoading = githubPending || (isOAuthLoading && oauthProvider === 'GitHub');

  useEffect(() => {
    const controller = new AbortController();
    authApi.oauthProviders(controller.signal)
      .then(({ data }) => setGithubOrigin(data?.github ? data.githubOrigin : null))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const handleGitHubLogin = async () => {
    if (githubOrigin !== window.location.origin) {
      window.location.assign(new URL(isRecruiter ? '/recruiter/login' : '/login', githubOrigin));
      return;
    }

    setError('');
    setIsOAuthLoading(true);
    setOauthProvider('GitHub');
    try {
      const role = isRecruiter ? 'RECRUITER' : 'JOB_SEEKER';
      const { data } = await authApi.startGitHubOAuth(role, window.location.origin);
      try {
        sessionStorage.setItem(GITHUB_LOGIN_MODE, isRecruiter ? 'recruiter' : 'candidate');
      } catch {
        // Storage is only used for choosing the form to display during the callback.
      }
      window.location.assign(data.authorizationUrl);
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể kết nối với GitHub. Vui lòng thử lại.');
      setIsOAuthLoading(false);
      setOauthProvider('');
    }
  };

  const handleGoogleError = () => {
    setError('Không thể kết nối với tài khoản Google. Vui lòng thử lại!');
    setIsOAuthLoading(false);
    setOauthProvider('');
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight sm:text-[28px]">{isRecruiter ? 'Đăng nhập nhà tuyển dụng' : 'Đăng nhập'}</h1>

      {/* Thông báo lỗi */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            role="alert"
            className="mb-4 p-3 rounded-[4px] bg-[#FEF2F2] border border-[#FECACA] text-[13px] font-medium text-[#991B1B] flex items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <CircleAlert className="h-4 w-4 text-[#C83E2B] shrink-0" />
              <span>{error}</span>
            </div>
            {unverifiedEmail && (
              <button
                type="button"
                onClick={handleVerifyNow}
                disabled={isResendingOtp}
                className="h-7 px-2.5 rounded-[4px] bg-[#C83E2B] hover:bg-[#A63222] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                {isResendingOtp ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  'Xác thực ngay'
                )}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Thông báo thành công */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: -6, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -6, height: 0 }}
            className="mb-4 p-3 rounded-[4px] bg-[#F0F9F3] border border-[#B7E1C4] text-[13px] font-medium text-[#166534] flex items-center gap-2"
          >
            <Check className="h-4 w-4 text-[#1E7B44] shrink-0" />
            <span>{success}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <form id={formId} onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {/* Email */}
        <div className="w-full space-y-1.5">
          <label htmlFor="email" className="block text-[13px] font-semibold text-[#152329]">
            {isRecruiter ? 'Email công việc' : 'Email'}
          </label>
          <FormInput
            id="email"
            type="email"
            placeholder={isRecruiter ? 'hr@company.com' : 'name@example.com'}
            autoComplete="email"
            disabled={isSubmitting || githubPending}
            error={!!errors.email}
            {...register('email')}
          />
          <FieldError message={errors.email?.message} id="email-error" />
        </div>

        {/* Password */}
        <div className="w-full space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="block text-[13px] font-semibold text-[#152329]">
              Mật khẩu
            </label>
            <Link
              to="/forgot-password"
              className="text-[12px] text-[#005F78] font-semibold hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            disabled={isSubmitting || githubPending}
            error={!!errors.password}
            {...register('password')}
          />
          <FieldError message={errors.password?.message} id="password-error" />
        </div>

        {(googleClientId || githubEnabled) && (
          <>
            {/* Social Login Divider */}
            <div className="flex items-center gap-3 my-3">
              <div className="h-px flex-1 bg-[#E5E9F0]" />
              <span className="text-[12px] font-medium text-[#4F616A]">Hoặc</span>
              <div className="h-px flex-1 bg-[#E5E9F0]" />
            </div>

            {/* Social Login Buttons */}
            <div className={googleClientId && githubEnabled ? "grid grid-cols-2 gap-3" : "grid gap-3"}>
              {googleClientId && (
                <GoogleOAuthProvider clientId={googleClientId}>
                  <GoogleSignInButton
                    disabled={isOAuthLoading || isSubmitting || githubPending}
                    loading={isOAuthLoading && oauthProvider === 'Google'}
                    onStart={() => {
                      setIsOAuthLoading(true);
                      setOauthProvider('Google');
                    }}
                    onSuccess={(token) => handleOAuthSuccess('Google', token)}
                    onError={handleGoogleError}
                  />
                </GoogleOAuthProvider>
              )}

              {githubEnabled && (
                <button
                  type="button"
                  disabled={isOAuthLoading || isSubmitting || githubPending}
                  onClick={handleGitHubLogin}
                  className={socialButtonClass}
                >
                  {githubLoading ? (
                    <Loader2 aria-hidden="true" className="h-4 w-4 motion-safe:animate-spin text-[#005F78]" />
                  ) : (
                    <FaGithub className="h-4 w-4 shrink-0" />
                  )}
                  <span role={githubPending ? 'status' : undefined}>{githubPending ? 'Đang xác thực GitHub…' : 'GitHub'}</span>
                </button>
              )}
            </div>
          </>
        )}

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting || githubPending}
            className="w-full h-10 px-4 rounded-[4px] bg-[#005F78] hover:bg-[#004457] disabled:opacity-60 text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang xử lý...</span>
              </>
            ) : (
              'Đăng nhập'
            )}
          </button>
        </div>
      </form>

      {/* Footer Links */}
      <div className="pt-5 space-y-2.5 text-center text-[13px]">
        <p className="text-[#4F616A]">
          Chưa có tài khoản?{' '}
          <Link
            to={isRecruiter ? '/recruiter/register' : '/register'}
            className="text-[#005F78] hover:underline font-semibold"
          >
            Đăng ký ngay
          </Link>
        </p>

        <Link
          to={isRecruiter ? '/login' : '/recruiter/login'}
          className="inline-block text-[#005F78] hover:underline"
        >
          {isRecruiter ? 'Đăng nhập dành cho ứng viên' : 'Đăng nhập dành cho nhà tuyển dụng'}
        </Link>
      </div>
    </div>
  );
}

export default LoginForm;
