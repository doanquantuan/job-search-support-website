import { jest } from '@jest/globals';

const prisma = {
  authUser: { findMany: jest.fn(), deleteMany: jest.fn() },
  oAuthAccount: { deleteMany: jest.fn() },
  refreshToken: {
    create: jest.fn(), findUnique: jest.fn(), findFirst: jest.fn(), findMany: jest.fn(),
    updateMany: jest.fn(), deleteMany: jest.fn(),
  },
  $executeRawUnsafe: jest.fn(),
  $transaction: jest.fn(),
};

jest.unstable_mockModule('../../src/config/prisma.js', () => ({ default: prisma }));

const { default: tokenService } = await import('../../src/services/token.service.js');
const { default: cleanupService } = await import('../../src/services/cleanup.service.js');
const { UnauthorizedError } = await import('#shared/utils/errors.util.js');

beforeEach(() => {
  jest.resetAllMocks();
});

test('signs access and refresh tokens for distinct verification paths', () => {
  const claims = { id: 'user-1', role: 'JOB_SEEKER' };
  const accessToken = tokenService.generateAccessTokens(claims);
  const refreshToken = tokenService.generateRefreshToken(claims);

  expect(tokenService.verifyAccessToken(accessToken)).toMatchObject(claims);
  expect(tokenService.verifyRefreshToken(refreshToken)).toMatchObject(claims);
  expect(() => tokenService.verifyAccessToken(refreshToken)).toThrow(UnauthorizedError);
  expect(() => tokenService.verifyRefreshToken(accessToken)).toThrow(UnauthorizedError);
});

test('stores refresh token expiry and supports lookup and revocation', async () => {
  const token = 'test-refresh-token';
  const userId = 'user-1';
  const record = { userId, token };
  const beforeSave = Date.now();
  prisma.refreshToken.findUnique.mockResolvedValue(record);
  prisma.refreshToken.findMany.mockResolvedValue([record]);
  prisma.refreshToken.findFirst.mockResolvedValue({ ...record, isRevoked: true });

  await tokenService.saveRefreshToken(userId, token);
  const { data } = prisma.refreshToken.create.mock.calls[0][0];
  expect(data).toMatchObject(record);
  expect(data.expiresAt.getTime() - beforeSave).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
  await expect(tokenService.findRefreshToken(token)).resolves.toEqual(record);
  await expect(tokenService.findRefreshTokensByUserId(userId)).resolves.toEqual([record]);
  expect(prisma.refreshToken.findUnique).toHaveBeenCalledWith({ where: { token } });
  expect(prisma.refreshToken.findMany).toHaveBeenCalledWith({ where: { userId } });

  await tokenService.revokeRefreshToken(token);
  expect(prisma.refreshToken.updateMany).toHaveBeenCalledWith({ where: { token }, data: { isRevoked: true } });
  await expect(tokenService.isRevoked(token)).resolves.toBe(true);
  expect(prisma.refreshToken.findFirst).toHaveBeenCalledWith({ where: { token, isRevoked: true } });
});

test('cleans up expired unverified users and their dependents in one transaction', async () => {
  prisma.authUser.findMany.mockResolvedValue([{ id: 'unverified-user' }]);
  prisma.authUser.deleteMany.mockResolvedValue({ count: 1 });
  prisma.$executeRawUnsafe.mockResolvedValue(0);
  prisma.$transaction.mockImplementation((transaction) => transaction(prisma));
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});

  try {
    await expect(cleanupService.cleanupUnverifiedUsers()).resolves.toBe(1);
  } finally {
    log.mockRestore();
  }

  const { where } = prisma.authUser.findMany.mock.calls[0][0];
  expect(where.isVerified).toBe(false);
  expect(where.createdAt.lt.getTime()).toBeLessThanOrEqual(Date.now() - 24 * 60 * 60 * 1000);
  const ids = { in: ['unverified-user'] };
  expect(prisma.oAuthAccount.deleteMany).toHaveBeenCalledWith({ where: { userId: ids } });
  expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { userId: ids } });
  expect(prisma.authUser.deleteMany).toHaveBeenCalledWith({ where: { id: ids } });
  expect(prisma.$transaction).toHaveBeenCalledTimes(1);
});

test('does not open a transaction when no unverified accounts are expired', async () => {
  prisma.authUser.findMany.mockResolvedValue([]);
  prisma.$executeRawUnsafe.mockResolvedValue(0);

  await expect(cleanupService.cleanupUnverifiedUsers()).resolves.toBe(0);
  expect(prisma.$transaction).not.toHaveBeenCalled();
});
