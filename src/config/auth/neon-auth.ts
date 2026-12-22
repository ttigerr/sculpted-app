// Google sign-in through Neon Auth, using sculpted-api's mobile bridge.
//
// Managed Neon Auth cannot redirect to an app URL scheme, so the backend
// runs the browser leg and hands back a one-time code:
//
//   app  -> system browser: {API_URL}/api/auth/mobile/start?provider=google
//                           &code_challenge=<S256>&state=<random>
//   API  -> Neon Auth -> Google -> Neon Auth -> API
//   API  -> app: com.sculpted.app://auth/callback?code=<code>&state=<state>
//   app  -> API: POST /api/auth/mobile/token {code, codeVerifier} -> tokens
//
// The code is useless without this app's PKCE verifier, and the state check
// rejects callbacks this app did not start.
import {AppState, Linking} from 'react-native';
import InAppBrowser from 'react-native-inappbrowser-reborn';
import {API_URL, AUTH_REDIRECT_URL} from 'src/config/env';
import {getRefreshToken, setTokens} from 'src/config/storage/token-storage';
import {codeChallengeS256, createCodeVerifier, randomBase64Url} from './pkce';

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

export type AccessTokenResponse = {
  accessToken: string; // Neon Auth JWT, ~15 minutes
  accessTokenExpiresAt: string;
  refreshToken: string; // opaque, wraps the ~7 day Neon session
  refreshTokenExpiresAt: string;
};

export type TokenPair = AccessTokenResponse & {
  user: AuthUser;
  // True until the user has saved their virtues: send them to onboarding.
  isNewUser: boolean;
};

// The user closed the browser or declined the Google consent screen.
export class SignInCancelledError extends Error {
  constructor() {
    super('Sign-in was cancelled');
    this.name = 'SignInCancelledError';
  }
}

export class AuthRequestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'AuthRequestError';
    this.status = status;
  }
}

const REQUEST_TIMEOUT_MS = 15_000;

export function buildStartUrl(codeChallenge: string, state: string): string {
  const query = [
    ['provider', 'google'],
    ['code_challenge', codeChallenge],
    ['code_challenge_method', 'S256'],
    ['state', state],
  ]
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&');
  return `${API_URL}/api/auth/mobile/start?${query}`;
}

// React Native's URLSearchParams cannot read values, so parse by hand.
export function parseQuery(url: string): Record<string, string> {
  const start = url.indexOf('?');
  if (start === -1) {
    return {};
  }
  const end = url.indexOf('#', start);
  const query = url.slice(start + 1, end === -1 ? undefined : end);
  const params: Record<string, string> = {};
  for (const part of query.split('&')) {
    if (!part) {
      continue;
    }
    const eq = part.indexOf('=');
    const key = eq === -1 ? part : part.slice(0, eq);
    const value = eq === -1 ? '' : part.slice(eq + 1);
    params[decodeURIComponent(key)] = decodeURIComponent(
      value.replace(/\+/g, ' '),
    );
  }
  return params;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const text = await response.text();
    let json: any = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!response.ok) {
      throw new AuthRequestError(
        response.status,
        json?.message || `Sign-in request failed (HTTP ${response.status})`,
      );
    }
    return json as T;
  } finally {
    clearTimeout(timer);
  }
}

// Fallback when no in-app auth browser is available: open the system browser
// and wait for the deep link. Returning to the app without the deep link
// counts as cancelling.
function openInSystemBrowser(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let cancelTimer: ReturnType<typeof setTimeout> | undefined;
    const finish = (callback: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      if (cancelTimer) {
        clearTimeout(cancelTimer);
      }
      linkSub.remove();
      appStateSub.remove();
      callback();
    };
    const linkSub = Linking.addEventListener('url', ({url: incoming}) => {
      if (incoming.startsWith(AUTH_REDIRECT_URL)) {
        finish(() => resolve(incoming));
      }
    });
    let leftApp = false;
    const appStateSub = AppState.addEventListener('change', next => {
      if (next !== 'active') {
        leftApp = true;
      } else if (leftApp) {
        // The deep link usually arrives together with the app becoming
        // active; give it a moment before treating this as a cancel.
        cancelTimer = setTimeout(
          () => finish(() => reject(new SignInCancelledError())),
          1500,
        );
      }
    });
    Linking.openURL(url).catch(error => finish(() => reject(error)));
  });
}

// Opens the sign-in page in ASWebAuthenticationSession (iOS) or a Custom Tab
// (Android) and resolves with the callback URL.
async function openAuthSession(url: string): Promise<string> {
  if (!(await InAppBrowser.isAvailable())) {
    return openInSystemBrowser(url);
  }
  const result = await InAppBrowser.openAuth(url, AUTH_REDIRECT_URL, {
    // Share the browser's cookies so a returning user is not asked to pick
    // their Google account every time.
    ephemeralWebSession: false,
    showTitle: false,
    enableUrlBarHiding: true,
    enableDefaultShare: false,
    showInRecents: true,
  });
  if (result.type === 'success' && result.url) {
    return result.url;
  }
  throw new SignInCancelledError();
}

// Runs the whole Google sign-in and stores the session tokens in the
// Keychain/Keystore.
export async function signInWithGoogle(): Promise<TokenPair> {
  const codeVerifier = createCodeVerifier();
  const state = randomBase64Url(16);
  const callbackUrl = await openAuthSession(
    buildStartUrl(codeChallengeS256(codeVerifier), state),
  );

  const params = parseQuery(callbackUrl);
  if (params.state !== state) {
    throw new Error('The sign-in response did not match this request.');
  }
  if (params.error === 'access_denied') {
    throw new SignInCancelledError();
  }
  if (params.error || !params.code) {
    throw new Error('Google sign-in failed. Please try again.');
  }

  const tokens = await postJson<TokenPair>('/api/auth/mobile/token', {
    code: params.code,
    codeVerifier,
  });
  await setTokens(tokens.accessToken, tokens.refreshToken);
  return tokens;
}

// Concurrent 401s share one refresh request instead of racing each other.
let refreshInFlight: Promise<string | null> | null = null;

/**
 * Trades the refresh token for a new access token and stores both.
 * Resolves to null when the session is gone (signed out, expired or the
 * account was deleted); rejects on network or server errors, which do not
 * mean the session is over.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        return null;
      }
      try {
        const tokens = await postJson<AccessTokenResponse>(
          '/api/auth/mobile/refresh',
          {refreshToken},
        );
        await setTokens(tokens.accessToken, tokens.refreshToken);
        return tokens.accessToken;
      } catch (error) {
        if (
          error instanceof AuthRequestError &&
          (error.status === 400 || error.status === 401)
        ) {
          return null;
        }
        throw error;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

// Creates an account with email + password (native sign-up, no Google).
// Mirrors signInWithGoogle's return shape so callers can share the same
// post-auth navigation logic.
export async function signUpWithEmail(
  email: string,
  password: string,
  name: string,
): Promise<TokenPair> {
  const tokens = await postJson<TokenPair>('/api/auth/email/signup', {
    email,
    password,
    name,
  });
  await setTokens(tokens.accessToken, tokens.refreshToken);
  return tokens;
}

// Signs in with email + password (native login, no Google).
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<TokenPair> {
  const tokens = await postJson<TokenPair>('/api/auth/email/signin', {
    email,
    password,
  });
  await setTokens(tokens.accessToken, tokens.refreshToken);
  return tokens;
}

// Ends the Neon session on the server. Best effort: signing out on the
// phone must work offline too.
export async function revokeSession(): Promise<void> {
  try {
    const refreshToken = await getRefreshToken();
    if (refreshToken) {
      await postJson('/api/auth/mobile/sign-out', {refreshToken});
    }
  } catch (error) {
    console.log('Could not revoke the session on the server:', error);
  }
}
