import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import {
  buildStartUrl,
  parseQuery,
  refreshAccessToken,
  revokeSession,
  SignInCancelledError,
  signInWithGoogle,
} from './neon-auth';
import {getRefreshToken, setTokens} from 'src/config/storage/token-storage';
import {API_URL} from 'src/config/env';

jest.mock('react-native-get-random-values', () => ({}));
jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: {isAvailable: jest.fn(), openAuth: jest.fn()},
}));
jest.mock('src/config/storage/token-storage', () => ({
  getRefreshToken: jest.fn(),
  setTokens: jest.fn(async () => {}),
}));

type AnyMock = ReturnType<typeof jest.fn<(...args: any[]) => any>>;
const isAvailable = InAppBrowser.isAvailable as unknown as AnyMock;
const openAuth = InAppBrowser.openAuth as unknown as AnyMock;
const fetchMock = jest.fn<(...args: any[]) => any>();
(globalThis as any).fetch = fetchMock;

const jsonResponse = (status: number, body: unknown) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => JSON.stringify(body),
});

const tokenPair = {
  accessToken: 'access-1',
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
  refreshToken: 'refresh-1',
  refreshTokenExpiresAt: '2030-01-07T00:00:00Z',
  user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
  isNewUser: false,
};

// Answers the browser leg like the API would, echoing the app's state.
const browserReturns = (query: (state: string) => string) => {
  openAuth.mockImplementation(async (url: string, redirect: string) => {
    const {state} = parseQuery(url);
    return {type: 'success', url: `${redirect}?${query(state)}`};
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  isAvailable.mockResolvedValue(true);
});

describe('buildStartUrl', () => {
  it('points at the API mobile bridge with a S256 challenge', () => {
    expect(buildStartUrl('chal+/=', 'st')).toBe(
      `${API_URL}/api/auth/mobile/start?provider=google` +
        '&code_challenge=chal%2B%2F%3D&code_challenge_method=S256&state=st',
    );
  });
});

describe('parseQuery', () => {
  it('decodes values and ignores the fragment', () => {
    expect(
      parseQuery('com.sculpted.app://auth/callback?code=a%2Fb&state=x+y#frag'),
    ).toEqual({code: 'a/b', state: 'x y'});
    expect(parseQuery('com.sculpted.app://auth/callback')).toEqual({});
  });
});

describe('signInWithGoogle', () => {
  it('exchanges the code with the PKCE verifier and stores the tokens', async () => {
    browserReturns(state => `code=one-time&state=${state}`);
    fetchMock.mockResolvedValue(jsonResponse(200, tokenPair));

    await expect(signInWithGoogle()).resolves.toEqual(tokenPair);

    expect(openAuth.mock.calls[0][1]).toBe('com.sculpted.app://auth/callback');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/api/auth/mobile/token`);
    const body = JSON.parse(init.body);
    expect(body.code).toBe('one-time');
    // The verifier hashes to the challenge sent in the start URL.
    const {codeChallengeS256} =
      jest.requireActual<typeof import('./pkce')>('./pkce');
    expect(parseQuery(openAuth.mock.calls[0][0]).code_challenge).toBe(
      codeChallengeS256(body.codeVerifier),
    );
    expect(setTokens).toHaveBeenCalledWith('access-1', 'refresh-1');
  });

  it('rejects a callback for a different sign-in', async () => {
    browserReturns(() => 'code=one-time&state=someone-else');
    await expect(signInWithGoogle()).rejects.toThrow('did not match');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('treats a closed browser or a declined consent as cancelled', async () => {
    openAuth.mockResolvedValue({type: 'cancel'});
    await expect(signInWithGoogle()).rejects.toBeInstanceOf(
      SignInCancelledError,
    );

    browserReturns(state => `error=access_denied&state=${state}`);
    await expect(signInWithGoogle()).rejects.toBeInstanceOf(
      SignInCancelledError,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('reports a failed code exchange', async () => {
    browserReturns(state => `code=used&state=${state}`);
    fetchMock.mockResolvedValue(
      jsonResponse(400, {message: 'Code expired', code: 'invalid_code'}),
    );
    await expect(signInWithGoogle()).rejects.toThrow('Code expired');
    expect(setTokens).not.toHaveBeenCalled();
  });
});

describe('refreshAccessToken', () => {
  const refreshToken = getRefreshToken as unknown as AnyMock;

  it('stores and returns the new tokens', async () => {
    refreshToken.mockResolvedValue('refresh-1');
    fetchMock.mockResolvedValue(
      jsonResponse(200, {...tokenPair, accessToken: 'access-2'}),
    );
    await expect(refreshAccessToken()).resolves.toBe('access-2');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      refreshToken: 'refresh-1',
    });
    expect(setTokens).toHaveBeenCalledWith('access-2', 'refresh-1');
  });

  it('shares one request between concurrent callers', async () => {
    refreshToken.mockResolvedValue('refresh-1');
    fetchMock.mockResolvedValue(jsonResponse(200, tokenPair));
    await Promise.all([refreshAccessToken(), refreshAccessToken()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('resolves null when the session is gone', async () => {
    refreshToken.mockResolvedValue(null);
    await expect(refreshAccessToken()).resolves.toBeNull();

    refreshToken.mockResolvedValue('revoked');
    fetchMock.mockResolvedValue(jsonResponse(401, {message: 'Signed out'}));
    await expect(refreshAccessToken()).resolves.toBeNull();
  });

  it('rejects on server errors, which do not end the session', async () => {
    refreshToken.mockResolvedValue('refresh-1');
    fetchMock.mockResolvedValue(jsonResponse(503, {message: 'Down'}));
    await expect(refreshAccessToken()).rejects.toThrow('Down');
  });
});

describe('revokeSession', () => {
  it('never throws, even offline', async () => {
    (getRefreshToken as unknown as AnyMock).mockResolvedValue('refresh-1');
    fetchMock.mockRejectedValue(new Error('offline'));
    jest.spyOn(console, 'log').mockImplementation(() => {});
    await expect(revokeSession()).resolves.toBeUndefined();
    expect(fetchMock.mock.calls[0][0]).toBe(
      `${API_URL}/api/auth/mobile/sign-out`,
    );
  });
});
