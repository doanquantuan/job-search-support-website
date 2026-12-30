import authService from '../services/auth.service.js';
import otpService from '../services/otp.service.js';
import githubOAuth, { AUTHORIZATION_TTL, STATE_PATTERN } from '../services/github-oauth.service.js';
import { successResponse } from '#shared/utils/response.util.js';
import { UnauthorizedError, BadRequestError } from '#shared/utils/errors.util.js';

const githubCookieName = (state) => 'githubOAuthState_' + state;
const githubCookieOptions = () => ({
  httpOnly: true,
  secure: githubOAuth.callbackOrigin()?.startsWith('https:') === true,
  sameSite: 'lax',
  path: '/api/v1/auth/oauth/github',
});

const isSecureRequest = (req) => {
  const forwardedProto = String(req?.headers?.['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === 'https';
  if (typeof req?.secure === 'boolean' && req.secure) return true;
  return process.env.NODE_ENV === 'production';
};

function sendOAuthSession(req, res, { user, accessToken, refreshToken }) {
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
  return successResponse(res, 'Đăng nhập mạng xã hội thành công', { user, accessToken }, 200);
}

class AuthController {
  async register(req, res, next) {
    try {
      const { email, fullName, password, role } = req.body;
      const result = await authService.register({ email, fullName, password, role });
      return successResponse(res, 'Đăng ký tài khoản thành công', result, 201);
    } catch (error) {
      next(error);
    }
  }

  async verifyOTP(req, res, next) {
    try {
      const { type, purpose, email, otp } = req.body;
      const otpType = type || (purpose === 'REGISTER' ? 'verify-email' : purpose === 'RESET_PASSWORD' ? 'forgot-password' : null);

      if (!otpType) {
        throw new BadRequestError('Mục đích xác thực (type hoặc purpose) không hợp lệ hoặc bị thiếu');
      }

      let result;
      if (otpType === 'verify-email') {
        result = await otpService.verifyEmail(email, otp);
      } else if (otpType === 'forgot-password') {
        result = await otpService.verifyForgotPassword(email, otp);
      } else {
        throw new BadRequestError('Mục đích xác thực không hợp lệ');
      }

      return successResponse(res, 'Xác thực email thành công', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async resendOTP(req, res, next) {
    try {
      const { type, purpose, email } = req.body;
      const otpType = type || (purpose === 'REGISTER' ? 'verify-email' : purpose === 'RESET_PASSWORD' ? 'forgot-password' : null);

      if (!otpType) {
        throw new BadRequestError('Mục đích gửi lại OTP (type hoặc purpose) không hợp lệ hoặc bị thiếu');
      }

      const result = await authService.resendOTP(otpType, email);
      return successResponse(res, 'Gửi lại mã OTP thành công', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async login(req, res, next) {
    try {
      const { email, password, expectedRole } = req.body;
      const { user, accessToken, refreshToken } = await authService.login(email, password, expectedRole);

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: isSecureRequest(req),
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      return successResponse(res, 'Đăng nhập thành công', { user, accessToken }, 200);
    } catch (error) {
      next(error);
    }

  }

  async refreshAccessToken(req, res, next) {
    try {
      const refreshToken = req.cookies?.refreshToken;

      if (!refreshToken) {
        throw new UnauthorizedError('Refresh token không tìm thấy');
      }
      const { user, accessToken } = await authService.refreshAccessToken(refreshToken);
      return successResponse(res, 'Lấy token mới thành công', { user, accessToken }, 200);
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      const refreshToken = req.cookies?.refreshToken;

      if (!refreshToken) {
        throw new UnauthorizedError('Refresh token không tìm thấy');
      }
      await authService.logout(refreshToken);
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: isSecureRequest(req),
        sameSite: 'strict',
      });
      return successResponse(res, 'Đăng xuất thành công', null, 200);
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      const { email } = req.body;
      const result = await authService.forgotPassword(email);
      return successResponse(res, 'Quên mật khẩu thành công', result, 200);
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req, res, next) {
    try {
      const { newPassword, resetToken } = req.body

      const result = await authService.resetPassword(resetToken, newPassword);
      return successResponse(res, 'Đặt lại mật khẩu thành công', result, 200);
    } catch (error) {
      next(error);
    }
  }

  oauthProviders(_req, res) {
    res.set('Cache-Control', 'no-store');
    const githubOrigin = githubOAuth.callbackOrigin();
    return successResponse(res, 'Phương thức đăng nhập', { github: Boolean(githubOrigin), githubOrigin });
  }

  async startGitHubOAuth(req, res, next) {
    res.set('Cache-Control', 'no-store');
    try {
      const { authorizationUrl, state } = await githubOAuth.start(req.body?.role, req.body?.origin);
      res.cookie(githubCookieName(state), state, { ...githubCookieOptions(), maxAge: AUTHORIZATION_TTL * 1000 });
      return successResponse(res, 'Bắt đầu đăng nhập GitHub', { authorizationUrl });
    } catch (error) {
      next(error);
    }
  }

  async completeGitHubOAuth(req, res, next) {
    res.set('Cache-Control', 'no-store');
    try {
      const { code, state } = req.body || {};
      const name = typeof state === 'string' && STATE_PATTERN.test(state) ? githubCookieName(state) : null;
      const cookieState = name ? req.cookies?.[name] : undefined;
      if (cookieState && state === cookieState) res.clearCookie(name, githubCookieOptions());
      const { token, role } = await githubOAuth.complete({ code, state, cookieState });
      const session = await authService.oauthLogin({ provider: 'GITHUB', token, role });
      return sendOAuthSession(req, res, session);
    } catch (error) {
      next(error);
    }
  }

  async oauthLogin(req, res, next) {
    try {
      const { provider, token, role } = req.body;
      const session = await authService.oauthLogin({ provider, token, role });
      return sendOAuthSession(req, res, session);
    } catch (error) {
      next(error);
    }
  }

}

export default new AuthController();
