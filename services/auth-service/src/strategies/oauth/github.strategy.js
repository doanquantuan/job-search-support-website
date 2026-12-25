import BaseOAuthStrategy from './base.strategy.js';
import { AppError, BadRequestError, UnauthorizedError } from '#shared/utils/errors.util.js';

async function githubUserData(path, token) {
  let response;
  try {
    response = await fetch('https://api.github.com' + path, {
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'Jobloria',
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new AppError('Tạm thời không thể tải thông tin tài khoản GitHub.', 503);
  }
  if (response.status === 401 || response.status === 403) {
    throw new UnauthorizedError('GitHub không cấp quyền đọc hồ sơ và email.');
  }
  if (!response.ok) throw new AppError('Tạm thời không thể tải thông tin tài khoản GitHub.', 503);
  return response.json();
}

class GitHubOAuthStrategy extends BaseOAuthStrategy {
  constructor() {
    super('GITHUB');
  }

  async verifyToken(token) {
    const [profile, emails] = await Promise.all([
      githubUserData('/user', token),
      githubUserData('/user/emails', token),
    ]);
    if (!Number.isSafeInteger(profile?.id) || profile.id <= 0) {
      throw new BadRequestError('Không thể xác thực danh tính GitHub');
    }
    const verifiedEmails = Array.isArray(emails)
      ? emails.filter(({ email, verified }) => verified === true && typeof email === 'string' && email.includes('@'))
      : [];
    const address = verifiedEmails.find(({ primary }) => primary === true) || verifiedEmails[0];
    if (!address) throw new BadRequestError('Hãy xác minh email trong GitHub để đăng nhập Jobloria.');

    return {
      providerUserId: String(profile.id),
      email: address.email.trim().toLowerCase(),
      fullName: profile.name?.trim() || profile.login,
      avatar: profile.avatar_url || null,
      isEmailVerified: true,
    };
  }
}

export default new GitHubOAuthStrategy();
