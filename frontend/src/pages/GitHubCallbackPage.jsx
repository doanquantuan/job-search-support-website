import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthFormLayout } from '@/features/auth/components/AuthFormLayout';
import { LoginForm } from '@/features/auth/components/LoginForm';
import { authApi, GITHUB_LOGIN_MODE } from '@/features/auth/services/authApi';
import { useAuthStore } from '@/store/useAuthStore';

export default function GitHubCallbackPage() {
  const { search, pathname } = useLocation();
  const navigate = useNavigate();
  const loginSuccess = useAuthStore((store) => store.loginSuccess);
  const exchange = useRef(null);
  const [mode] = useState(() => {
    try {
      return sessionStorage.getItem(GITHUB_LOGIN_MODE) === 'recruiter' ? 'recruiter' : 'candidate';
    } catch {
      return 'candidate';
    }
  });
  const loginPath = mode === 'recruiter' ? '/recruiter/login' : '/login';

  useEffect(() => {
    const showLoginError = (githubError) => {
      navigate(loginPath, { replace: true, state: { githubError } });
    };

    if (!exchange.current) {
      const params = new URLSearchParams(search);
      const code = params.get('code');
      const state = params.get('state');
      // Remove the authorization code from the visible URL before contacting the backend.
      window.history.replaceState(window.history.state, '', pathname);
      try {
        sessionStorage.removeItem(GITHUB_LOGIN_MODE);
      } catch {
        // Storage is optional for authentication.
      }
      if (params.get('error') || !code || !state) {
        showLoginError(params.get('error') === 'access_denied'
          ? 'Bạn đã hủy đăng nhập bằng GitHub.'
          : 'Bấm GitHub để bắt đầu một phiên đăng nhập mới.');
        return;
      }
      exchange.current = authApi.completeGitHubOAuth(code, state);
    }

    let active = true;
    exchange.current.then(({ data: { user, accessToken } }) => {
      if (!active) return;
      loginSuccess(user, accessToken);
      navigate(user.role === 'RECRUITER' ? '/recruiter' : '/', { replace: true });
    }).catch((err) => {
      if (active) showLoginError(err.response?.data?.message || 'Không thể đăng nhập bằng GitHub. Vui lòng thử lại.');
    });
    return () => { active = false; };
  }, [search, pathname, loginPath, loginSuccess, navigate]);

  return (
    <AuthFormLayout>
      <LoginForm mode={mode} githubPending />
    </AuthFormLayout>
  );
}
