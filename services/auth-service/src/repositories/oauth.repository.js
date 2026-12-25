import prisma from '../config/prisma.js';
import { ConflictError } from '#shared/utils/errors.util.js';

class OAuthRepository {

  async findByProviderAndId(provider, providerUserId) {
    const account = await prisma.oAuthAccount.findUnique({
      where: {
        provider_providerUserId: {
          provider,
          providerUserId,
        },
      },
      include: {
        user: true,
      },
    });

    if (!account) return null;

    return {
      id: account.id,
      userId: account.userId,
      provider: account.provider,
      providerUserId: account.providerUserId,
      createdAt: account.createdAt,
      user: account.user,
    };
  }

  async createOAuthAccount({ userId, provider, providerUserId }) {
    return this.linkOAuthAccount({ userId, provider, providerUserId });
  }

  async linkOAuthAccount({ userId, provider, providerUserId }) {
    try {
      return await prisma.oAuthAccount.create({ data: { userId, provider, providerUserId } });
    } catch (error) {
      if (error.code !== 'P2002') throw error;
      const existing = await this.findByProviderAndId(provider, providerUserId);
      if (existing?.userId === userId) return existing;
      throw new ConflictError('Tài khoản đã liên kết với một danh tính đăng nhập khác.');
    }
  }

  async deleteOAuthAccount(id) {
    return prisma.oAuthAccount.delete({
      where: { id },
    }).catch(() => null);
  }

  async createUserWithOAuth({
    email,
    fullName,
    role = 'JOB_SEEKER',
    isVerified = true,
    provider,
    providerUserId,
  }) {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.authUser.create({
        data: {
          email,
          fullName,
          role,
          isVerified,
          passwordHash: null,
        },
      });

      const oauthAccount = await tx.oAuthAccount.create({
        data: {
          userId: user.id,
          provider,
          providerUserId,
        },
      });

      return { user, oauthAccount };
    });

    return result.user;
  }
}

export default new OAuthRepository();
