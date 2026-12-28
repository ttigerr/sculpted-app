// resolvePostAuth against the real store and base query: a session the server
// has ended must not be mistaken for "offline".
import {jest, it, expect, beforeEach, afterAll} from '@jest/globals';
import {resolvePostAuth} from './post-auth-route';

jest.mock('@env', () => ({API_URL: 'https://api.test'}), {virtual: true});
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
}));
let mockToken: string | null = 'expired';
jest.mock('src/config/storage/token-storage', () => ({
  getAccessToken: jest.fn(async () => mockToken),
  clearTokens: jest.fn(async () => {
    mockToken = null;
  }),
}));
const mockRefresh = jest.fn<() => Promise<string | null>>();
jest.mock('src/config/auth/neon-auth', () => ({
  refreshAccessToken: () => mockRefresh(),
}));

// The real store leaves cache and persistence timers behind.
jest.useFakeTimers();
afterAll(() => {
  jest.clearAllTimers();
});

beforeEach(() => {
  mockToken = 'expired';
  global.fetch = jest.fn(
    async () =>
      new Response(JSON.stringify({message: 'Unauthorized'}), {
        status: 401,
        headers: {'Content-Type': 'application/json'},
      }),
  ) as unknown as typeof fetch;
});

it('reports signedOut when the refresh token is no longer accepted', async () => {
  mockRefresh.mockResolvedValue(null);

  await expect(resolvePostAuth()).resolves.toEqual({step: 'signedOut'});
});

it('fails open when the token cannot be refreshed because of the network', async () => {
  mockRefresh.mockRejectedValue(new Error('offline'));

  await expect(resolvePostAuth()).resolves.toEqual({step: 'done'});
});
