import { describe, test, expect, jest, beforeEach } from '@jest/globals';

const { getOAuthStrategy } = await import('../../src/strategies/oauth/index.js');
const { BadRequestError } = await import('#shared/utils/errors.util.js');

describe('OAuth Strategy Factory Unit Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('trả về GoogleStrategy khi provider là google (không phân biệt hoa thường)', () => {
    const strategy = getOAuthStrategy(' google ');
    expect(strategy.name).toBe('GOOGLE');
    expect(typeof strategy.verifyToken).toBe('function');
  });

  test('trả về FacebookStrategy khi provider là FACEBOOK', () => {
    const strategy = getOAuthStrategy('FACEBOOK');
    expect(strategy.name).toBe('FACEBOOK');
    expect(typeof strategy.verifyToken).toBe('function');
  });

  test('ném BadRequestError khi providerName rỗng hoặc không phải string', () => {
    expect(() => getOAuthStrategy('')).toThrow(BadRequestError);
    expect(() => getOAuthStrategy(null)).toThrow(BadRequestError);
    expect(() => getOAuthStrategy(123)).toThrow(BadRequestError);
  });

  test('ném BadRequestError khi provider chưa được hỗ trợ', () => {
    expect(() => getOAuthStrategy('GITHUB')).toThrow(BadRequestError);
  });
});
