import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useSimpleLogin from './useSimpleLogin';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

jest.mock('react-redux', () => ({
  useDispatch: jest.fn(() => jest.fn()),
}));

jest.mock('src/config/auth/neon-auth', () => ({
  signInWithGoogle: jest.fn(),
  SignInCancelledError: class SignInCancelledError extends Error {},
}));

jest.mock('src/config/storage/token-storage', () => ({
  getAccessToken: jest.fn(async () => null),
}));

jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: {isAvailable: jest.fn(), openAuth: jest.fn()},
}));

const {signInWithGoogle} = require('src/config/auth/neon-auth') as {
  signInWithGoogle: ReturnType<typeof jest.fn<(...args: any[]) => any>>;
};

const makeNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
});

const baseRoute = {params: {}, key: 'k', name: 'Login'} as const;

beforeEach(() => {
  jest.clearAllMocks();
});

it('routes a new user to onboarding with the object navigate overload so source reaches the tab', async () => {
  // Before the fac20f8 fix, navigate was called as navigate(name, {params:{source:'auth'}, key:'...'})
  // which is React Navigation's string overload: route.params becomes {params:{source:'auth'}, key:'...'}.
  // The BottomNavigation check `source === 'auth'` would receive undefined and default to profileNavigation.
  // After the fix, navigate is called as navigate({name, params:{source:'auth'}}) so route.params = {source:'auth'}.
  // Google sign-in now lives in src/modules/auth/shared/useContinueWithGoogle.ts,
  // exercised here through useSimpleLogin's handleSignUp (the "Sign up" button
  // on this screen, which is the Google flow).
  const navigation = makeNavigation();
  (signInWithGoogle as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser: true,
  });

  const {result} = renderHook(() =>
    useSimpleLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleSignUp();
  });

  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  const [arg] = (navigation.navigate as any).mock.calls[0];
  // Must be a single object argument — string+options overload nests source one level too deep.
  expect(typeof arg).toBe('object');
  expect(arg).toEqual({
    name: navigationScreenNames.onboardingFirstStep,
    params: {source: 'auth'},
  });
});

it('routes an existing user straight to the home screen', async () => {
  const navigation = makeNavigation();
  (signInWithGoogle as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser: false,
  });

  const {result} = renderHook(() =>
    useSimpleLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleSignUp();
  });

  expect(navigation.navigate).toHaveBeenCalledWith(
    navigationScreenNames.bottomNavigation,
    {source: 'auth'},
  );
});

it('shows an alert when sign-in fails with a non-cancellation error', async () => {
  const navigation = makeNavigation();
  (signInWithGoogle as any).mockRejectedValue(new Error('Network error'));
  jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});

  const {result} = renderHook(() =>
    useSimpleLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleSignUp();
  });

  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(require('react-native').Alert.alert).toHaveBeenCalledWith(
    'Sign-in failed',
    'Network error',
  );
});

it('navigates to the dedicated email-login screen from the "Log in" link', () => {
  const navigation = makeNavigation();
  const {result} = renderHook(() =>
    useSimpleLogin({navigation, route: baseRoute}),
  );

  act(() => {
    result.current.goToEmailLogin();
  });

  expect(navigation.navigate).toHaveBeenCalledWith(
    navigationScreenNames.emailLogin,
  );
});
