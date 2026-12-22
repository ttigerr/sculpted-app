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

jest.mock('src/store/api/api', () => ({
  useUpdateProfileMutation: jest.fn(() => [
    jest.fn(() => ({unwrap: () => Promise.resolve()})),
  ]),
}));

jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: {isAvailable: jest.fn(), openAuth: jest.fn()},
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

const fillForm = async (result: {current: ReturnType<typeof useSignUp>}) => {
  await act(async () => {
    result.current.setValue('firstName', 'Ann');
    result.current.setValue('lastName', 'Lee');
    result.current.setValue('email', 'ann@example.com');
    result.current.setValue('password', 'Password1');
    result.current.setValue('confirmPassword', 'Password1');
    result.current.setValue('phone', '');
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
