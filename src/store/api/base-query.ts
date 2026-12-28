import {
  BaseQueryFn,
  FetchArgs,
  fetchBaseQuery,
  FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import {API_URL} from 'src/config/env';
import {refreshAccessToken} from 'src/config/auth/neon-auth';
import {clearTokens, getAccessToken} from 'src/config/storage/token-storage';
import {logout, setSessionExpired} from 'src/store/slices/auth/authSlice';

const REQUEST_TIMEOUT_MS = 15_000;

const rawBaseQuery = fetchBaseQuery({
  baseUrl: `${API_URL}/api/`,
  timeout: REQUEST_TIMEOUT_MS,
  prepareHeaders: async headers => {
    headers.set('Accept', 'application/json');
    const token = await getAccessToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const notSignedIn: FetchBaseQueryError = {
  status: 401,
  data: {message: 'Not signed in', code: 'not_signed_in'},
};

/**
 * Sends the Neon Auth access token from the Keychain with every request. On a
 * 401 it refreshes the token once and retries; if the session is gone it
 * signs the user out of the app.
 */
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  // Signed out: don't hit the API (and don't sign out again), so screens that
  // are still mounted can't loop through 401 -> logout -> refetch.
  if (!(await getAccessToken())) {
    return {error: notSignedIn};
  }

  let result = await rawBaseQuery(args, api, extraOptions);
  if (result.error?.status !== 401) {
    return result;
  }

  let newToken: string | null;
  try {
    newToken = await refreshAccessToken();
  } catch {
    // Offline or the API is down: keep the session and report the 401.
    return result;
  }

  if (newToken) {
    result = await rawBaseQuery(args, api, extraOptions);
    if (result.error?.status !== 401) {
      return result;
    }
  }

  await clearTokens();
  api.dispatch(logout());
  api.dispatch(setSessionExpired(true));
  return result;
};

// The API's error body is `{message, code?}`.
export function apiErrorMessage(error: unknown): string {
  const data = (error as {data?: {message?: unknown}} | undefined)?.data;
  if (data && typeof data.message === 'string') {
    return data.message;
  }
  const message = (error as {error?: unknown} | undefined)?.error;
  return typeof message === 'string' ? message : 'Something went wrong.';
}
