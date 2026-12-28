import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useEmailLogin from './useEmailLogin';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

jest.mock('react-redux', () => ({
  useDispatch: jest.fn(() => jest.fn()),
}));

jest.mock('src/config/auth/neon-auth', () => ({
  signInWithEmail: jest.fn(),
  signInWithGoogle: jest.fn(),
  SignInCancelledError: class SignInCancelledError extends Error {},
}));

// useEmailLogin.ts imports emailRules/passwordRules from ../sign-up/useSignUp
// to avoid duplicating validation; mock out that module's other dependencies
// so this suite doesn't have to pull in react-native-toast-message/RTK Query.
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));
jest.mock('src/store/api/api', () => ({
  useUpdateProfileMutation: jest.fn(() => [
    jest.fn(() => ({unwrap: () => Promise.resolve()})),
  ]),
}));
jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: {isAvailable: jest.fn(), openAuth: jest.fn()},
}));

jest.mock('src/modules/auth/shared/post-auth-route', () => ({
  resolvePostAuth: jest.fn(),
}));

const {resolvePostAuth} =
  require('src/modules/auth/shared/post-auth-route') as {
    resolvePostAuth: jest.Mock<(...args: any[]) => Promise<any>>;
  };

const {signInWithEmail, signInWithGoogle} =
  require('src/config/auth/neon-auth') as {
    signInWithEmail: ReturnType<typeof jest.fn<(...args: any[]) => any>>;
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

const baseRoute = {params: {}, key: 'k', name: 'EmailLogin'} as const;

beforeEach(() => {
  jest.clearAllMocks();
  resolvePostAuth.mockImplementation(async ({virtuesMissing}) => ({
    step: virtuesMissing ? 'virtues' : 'done',
  }));
});

it('routes a new user to onboarding with the object navigate overload so source reaches the tab', async () => {
  const navigation = makeNavigation();
  (signInWithEmail as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser: true,
  });

  const {result} = renderHook(() =>
    useEmailLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleEmailLogin();
  });

  expect(signInWithEmail).toHaveBeenCalled();
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  const [arg] = (navigation.navigate as any).mock.calls[0];
  // Must be a single object argument — string+options overload nests source
  // one level too deep (same regression guard as useContinueWithGoogle.test.ts).
  expect(typeof arg).toBe('object');
  expect(arg).toEqual({
    name: navigationScreenNames.onboardingFirstStep,
    params: {source: 'auth'},
  });
});

it('routes an existing user straight to the home screen', async () => {
  const navigation = makeNavigation();
  (signInWithEmail as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser: false,
  });

  const {result} = renderHook(() =>
    useEmailLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleEmailLogin();
  });

  expect(resolvePostAuth).toHaveBeenCalledWith({virtuesMissing: false});
  expect(navigation.navigate).toHaveBeenCalledWith({
    name: navigationScreenNames.bottomNavigation,
    params: {source: 'auth'},
  });
});

it('routes a user who has not answered about devices to that step only', async () => {
  const navigation = makeNavigation();
  (signInWithEmail as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser: false,
  });
  resolvePostAuth.mockResolvedValue({step: 'devices', devicesAnswered: false});

  const {result} = renderHook(() =>
    useEmailLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleEmailLogin();
  });

  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).toHaveBeenCalledWith({
    name: navigationScreenNames.onboardingDevicesStep,
    params: {source: 'auth'},
  });
});

it('shows an alert when email/password sign-in fails', async () => {
  const navigation = makeNavigation();
  (signInWithEmail as any).mockRejectedValue(new Error('Invalid credentials'));
  jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});

  const {result} = renderHook(() =>
    useEmailLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.handleEmailLogin();
  });

  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(require('react-native').Alert.alert).toHaveBeenCalledWith(
    'Log in failed',
    'Invalid credentials',
  );
});

it('continueWithGoogle (shared hook) produces the same navigate-call shape as on its own', async () => {
  // Regression guard: Google sign-in moved to
  // src/modules/auth/shared/useContinueWithGoogle.ts and is reused here, so
  // this screen's "Continue with Google" button must keep the same
  // object-overload navigate() shape as useContinueWithGoogle.test.ts.
  const navigation = makeNavigation();
  (signInWithGoogle as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann', email: 'ann@example.com', image: null},
    isNewUser: true,
  });

  const {result} = renderHook(() =>
    useEmailLogin({navigation, route: baseRoute}),
  );

  await act(async () => {
    await result.current.continueWithGoogle();
  });

  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  const [arg] = (navigation.navigate as any).mock.calls[0];
  expect(typeof arg).toBe('object');
  expect(arg).toEqual({
    name: navigationScreenNames.onboardingFirstStep,
    params: {source: 'auth'},
  });
});

it('goToSignUp navigates to the sign-up screen', () => {
  const navigation = makeNavigation();
  const {result} = renderHook(() =>
    useEmailLogin({navigation, route: baseRoute}),
  );

  act(() => {
    result.current.goToSignUp();
  });

  expect(navigation.navigate).toHaveBeenCalledWith({
    name: navigationScreenNames.signUp,
    params: {source: 'auth'},
  });
});
