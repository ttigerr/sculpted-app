import {jest, it, expect, beforeEach} from '@jest/globals';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {signOut} from './sign-out';
import {store, persistor} from 'src/store/store';
import {setUserData} from 'src/store/slices/auth/authSlice';
import {clearTokens} from 'src/config/storage/token-storage';
import {revokeSession} from 'src/config/auth/neon-auth';
import {api} from 'src/store/api/api';

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiRemove: jest.fn(async () => {}),
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
  removeItem: jest.fn(async () => {}),
}));

jest.mock('src/config/storage/token-storage', () => ({
  clearTokens: jest.fn(async () => {}),
}));

jest.mock('src/config/auth/neon-auth', () => ({
  revokeSession: jest.fn(async () => {}),
  refreshAccessToken: jest.fn(async () => null),
}));

jest.spyOn(persistor, 'flush').mockResolvedValue(undefined as never);

beforeEach(() => {
  jest.clearAllMocks();
  store.dispatch(
    setUserData({
      token: 'access-token',
      id: 'dev-user',
      name: 'Nick',
      email: 'n@x.co',
    }),
  );
});

it('ends the server session, then clears tokens, phone data and the profile', async () => {
  await signOut();

  expect(revokeSession).toHaveBeenCalled();
  expect(clearTokens).toHaveBeenCalled();
  expect(
    (revokeSession as ReturnType<typeof jest.fn>).mock.invocationCallOrder[0],
  ).toBeLessThan(
    (clearTokens as ReturnType<typeof jest.fn>).mock.invocationCallOrder[0],
  );
  expect(AsyncStorage.multiRemove).toHaveBeenCalledWith(
    expect.arrayContaining(['compass', 'journalReminder']),
  );
  expect(store.getState().auth.token).toBeNull();
  expect(store.getState().auth.user.email).toBe('');
  expect(persistor.flush).toHaveBeenCalled();
});

it('still clears the profile when the keychain fails', async () => {
  (
    clearTokens as ReturnType<typeof jest.fn<(...args: any[]) => any>>
  ).mockRejectedValueOnce(new Error('keychain locked'));

  await signOut();

  expect(AsyncStorage.multiRemove).toHaveBeenCalled();
  expect(store.getState().auth.user.id).toBe('');
});

it('drops the cached compass and tasks', async () => {
  // RTK Query schedules cache cleanup timers; keep them out of real time.
  jest.useFakeTimers();
  await store.dispatch(
    api.util.upsertQueryData('getTasks', undefined, [
      {
        id: 't1',
        title: 'Mine',
        description: '',
        isCompleted: false,
        creationDate: 0,
        scheduledDate: null,
      },
    ]),
  );
  expect(api.endpoints.getTasks.select()(store.getState()).data).toHaveLength(
    1,
  );

  await signOut();

  expect(
    api.endpoints.getTasks.select()(store.getState()).data,
  ).toBeUndefined();
  jest.clearAllTimers();
  jest.useRealTimers();
});
