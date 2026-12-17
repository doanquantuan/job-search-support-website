import { jest } from '@jest/globals';

const verifyIdToken = jest.fn();
jest.unstable_mockModule('google-auth-library', () => ({
  OAuth2Client: class {
    verifyIdToken = verifyIdToken;
  },
}));

const { getOAuthStrategy } = await import('../../src/strategies/oauth/index.js');
const { BadRequestError } = await import('#shared/utils/errors.util.js');

let fetchMock;
beforeEach(() => {
  verifyIdToken.mockReset();
  fetchMock = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Unexpected external request'));
});

afterEach(() => {
  jest.restoreAllMocks();
});

test.each([undefined, 'unsupported-provider'])('rejects unsupported OAuth provider %s', (provider) => {
  expect(() => getOAuthStrategy(provider)).toThrow(BadRequestError);
});

test.each(['GOOGLE', 'FACEBOOK'])('%s rejects missing credentials before contacting the provider', async (provider) => {
  await expect(getOAuthStrategy(provider).verifyToken('')).rejects.toBeInstanceOf(BadRequestError);
  expect(verifyIdToken).not.toHaveBeenCalled();
  expect(fetchMock).not.toHaveBeenCalled();
});

test('extracts normalized identity from a verified Google ID token', async () => {
  verifyIdToken.mockResolvedValue({
    getPayload: () => ({ sub: 'google-1', email: ' CANDIDATE@EXAMPLE.COM ', email_verified: true }),
  });

  const result = await getOAuthStrategy(' google ').verifyToken('test-id-token');

  expect(result).toMatchObject({
    providerUserId: 'google-1', email: 'candidate@example.com', isEmailVerified: true, avatar: null,
  });
  expect(verifyIdToken).toHaveBeenCalledWith({
    idToken: 'test-id-token', audience: process.env.GOOGLE_CLIENT_ID,
  });
  expect(fetchMock).not.toHaveBeenCalled();
});

test('retrieves the Google profile when the login uses an OAuth access token', async () => {
  verifyIdToken.mockRejectedValue(new Error('Token is not an ID token'));
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({ sub: 'google-1', email: 'candidate@example.com', name: 'Candidate' }),
  });

  await expect(getOAuthStrategy('GOOGLE').verifyToken('test-access-token')).resolves.toEqual({
    providerUserId: 'google-1', email: 'candidate@example.com', fullName: 'Candidate',
    avatar: null, isEmailVerified: false,
  });
  expect(fetchMock).toHaveBeenCalledWith('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: 'Bearer test-access-token' },
  });
});

test('rejects a Google response without an email', async () => {
  verifyIdToken.mockResolvedValue({ getPayload: () => ({ sub: 'google-1' }) });
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ sub: 'google-1' }) });

  await expect(getOAuthStrategy('GOOGLE').verifyToken('test-token')).rejects.toBeInstanceOf(BadRequestError);
});

test.each([
  [{ id: 'facebook-1', name: 'Candidate', email: ' CANDIDATE@EXAMPLE.COM ' }, 'candidate@example.com', true],
  [{ id: 'facebook-1', name: 'Candidate' }, 'fb_facebook-1@facebook.jobsearch.com', false],
])('translates the Facebook profile into an application identity', async (profile, email, isEmailVerified) => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => profile });

  await expect(getOAuthStrategy('FACEBOOK').verifyToken('test-facebook-token')).resolves.toMatchObject({
    providerUserId: profile.id, fullName: profile.name, email, isEmailVerified,
  });
  expect(new URL(fetchMock.mock.calls[0][0]).hostname).toBe('graph.facebook.com');
});

test('rejects a Facebook response without a user id', async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => ({ email: 'candidate@example.com' }) });

  await expect(getOAuthStrategy('FACEBOOK').verifyToken('test-token')).rejects.toBeInstanceOf(BadRequestError);
});
