import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useContinueWithGoogle from './useContinueWithGoogle';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

jest.mock('src/config/auth/neon-auth', () => ({
  signInWithGoogle: jest.fn(),
  SignInCancelledError: class SignInCancelledError extends Error {},
}));
jest.mock('./post-auth-route', () => ({resolvePostAuth: jest.fn()}));

const {signInWithGoogle, SignInCancelledError} =
  require('src/config/auth/neon-auth') as any;
const {resolvePostAuth} = require('./post-auth-route') as {
  resolvePostAuth: jest.Mock<(...args: any[]) => Promise<any>>;
};

const makeNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
});

const signIn = async (isNewUser: boolean) => {
  signInWithGoogle.mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser,
  });
  const navigation = makeNavigation();
  const {result} = renderHook(() =>
    useContinueWithGoogle(navigation, jest.fn()),
  );
  await act(async () => {
    await result.current.continueWithGoogle();
  });
  return navigation;
};

beforeEach(() => {
  jest.clearAllMocks();
});

it.each([
  [true, 'virtues', navigationScreenNames.onboardingFirstStep],
  [false, 'devices', navigationScreenNames.onboardingDevicesStep],
  [false, 'done', navigationScreenNames.bottomNavigation],
])(
  'isNewUser=%s resolving to %s navigates to %s',
  async (isNewUser, step, name) => {
    resolvePostAuth.mockResolvedValue({step});

    const navigation = await signIn(isNewUser);

    expect(resolvePostAuth).toHaveBeenCalledWith({virtuesMissing: isNewUser});
    // A single object argument: the string+options overload nests `source`
    // one level too deep.
    expect(navigation.navigate).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith({
      name,
      params: {source: 'auth'},
    });
    expect(navigation.reset).not.toHaveBeenCalled();
  },
);

it('shows an alert when sign-in fails with a non-cancellation error', async () => {
  const alert = jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});
  signInWithGoogle.mockRejectedValue(new Error('Network error'));
  const navigation = makeNavigation();
  const {result} = renderHook(() =>
    useContinueWithGoogle(navigation, jest.fn()),
  );

  await act(async () => {
    await result.current.continueWithGoogle();
  });

  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(alert).toHaveBeenCalledWith('Sign-in failed', 'Network error');
});

it('stays quiet when the user cancels', async () => {
  const alert = jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});
  alert.mockClear();
  signInWithGoogle.mockRejectedValue(new SignInCancelledError());
  const navigation = makeNavigation();
  const {result} = renderHook(() =>
    useContinueWithGoogle(navigation, jest.fn()),
  );

  await act(async () => {
    await result.current.continueWithGoogle();
  });

  expect(alert).not.toHaveBeenCalled();
  expect(navigation.navigate).not.toHaveBeenCalled();
});
