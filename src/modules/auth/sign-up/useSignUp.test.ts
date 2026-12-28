import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useSignUp from './useSignUp';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

jest.mock('react-redux', () => ({
  useDispatch: jest.fn(() => jest.fn()),
}));

jest.mock('src/config/auth/neon-auth', () => ({
  signUpWithEmail: jest.fn(),
}));

const mockUpdateProfile = jest.fn(() => ({unwrap: () => Promise.resolve()}));
jest.mock('src/store/api/api', () => ({
  useUpdateProfileMutation: jest.fn(() => [mockUpdateProfile]),
}));

jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: {isAvailable: jest.fn(), openAuth: jest.fn()},
}));

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));

const {signUpWithEmail} = require('src/config/auth/neon-auth') as {
  signUpWithEmail: ReturnType<typeof jest.fn<(...args: any[]) => any>>;
};

const makeNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
});

const baseRoute = {params: {}, key: 'k', name: 'SignUp'} as const;

beforeEach(() => {
  jest.clearAllMocks();
});

const fillForm = async (
  result: {current: ReturnType<typeof useSignUp>},
  overrides: Partial<{
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
    phone: string;
  }> = {},
) => {
  const values = {
    firstName: 'Ann',
    lastName: 'Lee',
    email: 'ann@example.com',
    password: 'Password1',
    confirmPassword: 'Password1',
    phone: '',
    ...overrides,
  };
  await act(async () => {
    result.current.setValue('firstName', values.firstName);
    result.current.setValue('lastName', values.lastName);
    result.current.setValue('email', values.email);
    result.current.setValue('password', values.password);
    result.current.setValue('confirmPassword', values.confirmPassword);
    result.current.setValue('phone', values.phone);
    // Mark the date of birth as picked, same as the user interacting with
    // the DateSelector modal, so onSubmit's dobSelected guard doesn't block
    // these happy-path tests (see 'blocks submission ... date of birth').
    result.current.setBdDate(new Date('1990-01-01'));
  });
};

it('signs up a new native user and routes to onboarding with the object navigate overload', async () => {
  // Mirrors useSimpleLogin.test.ts: navigate must be called as
  // navigate({name, params:{source:'auth'}}) so route.params stays
  // {source:'auth'} (not nested one level too deep under `params`).
  const navigation = makeNavigation();
  (signUpWithEmail as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann Lee', email: 'ann@example.com', image: null},
    isNewUser: true,
  });

  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));
  await fillForm(result);

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(signUpWithEmail).toHaveBeenCalledWith(
    'ann@example.com',
    'Password1',
    'Ann Lee',
  );
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  const [arg] = (navigation.navigate as any).mock.calls[0];
  // Must be a single object argument — string+options overload nests source
  // one level too deep (see useSimpleLogin.test.ts).
  expect(typeof arg).toBe('object');
  expect(arg).toEqual({
    name: navigationScreenNames.onboardingFirstStep,
    params: {source: 'auth'},
  });
});

it('shows an alert when sign-up fails', async () => {
  const navigation = makeNavigation();
  (signUpWithEmail as any).mockRejectedValue(new Error('Email already in use'));
  jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});

  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));
  await fillForm(result);

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(require('react-native').Alert.alert).toHaveBeenCalledWith(
    'Sign-up failed',
    'Email already in use',
  );
});

it('blocks submission with a required-field error when no date of birth has been picked', async () => {
  // Regression test: before this fix, useState(new Date()) meant a user who
  // never opened the DateSelector silently submitted today's date as their
  // birthday. Now submission must be blocked until setBdDate has been
  // called at least once (i.e. the user picked a date).
  const navigation = makeNavigation();
  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));

  await act(async () => {
    result.current.setValue('firstName', 'Ann');
    result.current.setValue('lastName', 'Lee');
    result.current.setValue('email', 'ann@example.com');
    result.current.setValue('password', 'Password1');
    result.current.setValue('confirmPassword', 'Password1');
    result.current.setValue('phone', '');
    // Deliberately do not call setBdDate(), so dobSelected stays false.
  });

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(signUpWithEmail).not.toHaveBeenCalled();
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(result.current.dobError).toBe('Required field');
});

it('still signs the user in and navigates to onboarding, with a non-blocking toast, when the profile-update call fails after a successful signup', async () => {
  // Folded in from useSignUp.qa.test.ts (profile-update-failure-still-navigates),
  // extended to also assert the new non-blocking toast is shown.
  (signUpWithEmail as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann Lee', email: 'ann@example.com'},
    isNewUser: true,
  });
  mockUpdateProfile.mockReturnValue({
    unwrap: () => Promise.reject(new Error('backend not merged (KAN-5)')),
  });
  jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});

  const navigation = makeNavigation();
  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));
  await fillForm(result);

  await act(async () => {
    await result.current.onSubmit();
  });

  // Navigation to onboarding must still happen (user is not stuck on the
  // sign-up screen or shown a failure alert for an internal profile sync).
  expect(navigation.navigate).toHaveBeenCalledWith({
    name: navigationScreenNames.onboardingFirstStep,
    params: {source: 'auth'},
  });
  expect(require('react-native').Alert.alert).not.toHaveBeenCalledWith(
    'Sign-up failed',
    expect.anything(),
  );

  // The failure must not be completely silent: a non-blocking toast surfaces it.
  const Toast = require('react-native-toast-message').default;
  expect(Toast.show).toHaveBeenCalledWith(
    expect.objectContaining({
      type: 'error',
      text1: expect.stringContaining('could'),
    }),
  );
});

it('confirmPasswordRules.validate rejects a confirmPassword that does not match password', async () => {
  // Folded in from useSignUp.qa.test.ts. A renderHook-only test never
  // mounts the TextInput's <Controller rules={...}>, so handleSubmit()
  // can't exercise this mismatch through the form; we test the exported
  // validate function directly instead, which is the actual logic used.
  const navigation = makeNavigation();
  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));
  await fillForm(result, {password: 'Password1', confirmPassword: 'Password1'});

  const validate = (result.current.confirmPasswordRules as any).validate;
  expect(validate('Different1')).toBe('Passwords do not match');
  expect(validate('Password1')).toBe(true);
});

it('goToLogin navigates to the dedicated email-login screen', () => {
  const navigation = makeNavigation();
  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));

  act(() => {
    result.current.goToLogin();
  });

  expect(navigation.navigate).toHaveBeenCalledTimes(1);
  const [arg] = (navigation.navigate as any).mock.calls[0];
  expect(arg.name).toBe(navigationScreenNames.emailLogin);
});

it('sends the date of birth as YYYY-MM-DD', async () => {
  (signUpWithEmail as any).mockResolvedValue({
    accessToken: 'access-1',
    user: {id: 'u1', name: 'Ann Lee', email: 'ann@example.com'},
    isNewUser: true,
  });
  const navigation = makeNavigation();
  const {result} = renderHook(() => useSignUp({navigation, route: baseRoute}));
  await fillForm(result);
  // Late in the local day, so a UTC conversion would shift the date in some
  // time zones.
  await act(async () => {
    result.current.setBdDate(new Date(1990, 0, 5, 23, 30));
  });

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(mockUpdateProfile).toHaveBeenCalledWith(
    expect.objectContaining({birthday: '1990-01-05'}),
  );
});
