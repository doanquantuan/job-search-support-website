import { createHash, randomBytes } from 'node:crypto';
import redis from '../config/redis.js';
import { AppError, BadRequestError, UnauthorizedError } from '#shared/utils/errors.util.js';

const AUTHORIZATION_TTL = 600;
const STATE_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CALLBACK_PATH = '/auth/github/callback';

function getConfiguration() {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;

  const configuredCallback = process.env.GITHUB_OAUTH_CALLBACK_URL?.trim();
  const production = process.env.NODE_ENV === 'production';
  try {
    const callback = new URL(configuredCallback || (production ? '' : 'http://localhost:3000' + CALLBACK_PATH));
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(callback.hostname);
    if (callback.protocol !== 'https:' && (production || !local || callback.protocol !== 'http:')) return null;
    if (callback.pathname !== CALLBACK_PATH || callback.search || callback.hash || callback.username || callback.password) return null;
    return { clientId, clientSecret, redirectUri: callback.href };
  } catch {
    return null;
  }
}

function requireConfiguration() {
  const configuration = getConfiguration();
  if (!configuration) throw new AppError('Đăng nhập GitHub chưa được cấu hình', 503);
  return configuration;
}

const githubOAuth = {
  callbackOrigin() {
    const config = getConfiguration();
    return config ? new URL(config.redirectUri).origin : null;
  },

  async start(role = 'JOB_SEEKER', origin) {
    const { clientId, redirectUri } = requireConfiguration();
    if (!['JOB_SEEKER', 'RECRUITER'].includes(role)) throw new BadRequestError('Vai trò không hợp lệ');
    if (origin !== undefined && origin !== new URL(redirectUri).origin) {
      throw new BadRequestError('Hãy bắt đầu đăng nhập GitHub trên cùng tên miền với địa chỉ callback.');
    }

    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    await redis.setex('auth:github:' + state, AUTHORIZATION_TTL, JSON.stringify({ verifier, role }));

    const authorizationUrl = new URL('https://github.com/login/oauth/authorize');
    authorizationUrl.search = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: 'read:user user:email',
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    }).toString();
    return { authorizationUrl: authorizationUrl.href, state };
  },

  async complete({ code, state, cookieState }) {
    const { clientId, clientSecret, redirectUri } = requireConfiguration();
    if (typeof state !== 'string' || !STATE_PATTERN.test(state) || state !== cookieState) {
      throw new UnauthorizedError('Không tìm thấy phiên GitHub trong trình duyệt này. Hãy quay lại trang đăng nhập và bấm GitHub để bắt đầu lại.');
    }
    if (typeof code !== 'string' || !code.trim() || code.length > 512) {
      throw new BadRequestError('Mã đăng nhập GitHub không hợp lệ');
    }

    // Consume the state atomically so concurrent callbacks cannot reuse it.
    const attempt = await redis.getdel('auth:github:' + state);
    if (!attempt) throw new UnauthorizedError('Phiên GitHub đã hết hạn hoặc đã được dùng. Hãy quay lại trang đăng nhập để thử lại.');
    const { verifier, role } = JSON.parse(attempt);

    let response;
    let data;
    try {
      response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          code,
          code_verifier: verifier,
        }),
        signal: AbortSignal.timeout(8000),
      });
      data = await response.json();
    } catch {
      throw new AppError('Tạm thời không thể kết nối với GitHub. Vui lòng thử lại.', 503);
    }
    if (!response.ok || typeof data?.access_token !== 'string' || !data.access_token) {
      throw new UnauthorizedError('GitHub không chấp nhận mã đăng nhập. Vui lòng thử lại.');
    }
    return { token: data.access_token, role };
  },
};

export { AUTHORIZATION_TTL, STATE_PATTERN };
export default githubOAuth;
