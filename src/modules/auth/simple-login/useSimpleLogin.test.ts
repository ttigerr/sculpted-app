import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useSimpleLogin from './useSimpleLogin';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

jest.mock('react-redux', () => {
  const dispatch = jest.fn();
  return {useDispatch: () => dispatch};
});
jest.mock('src/config/storage/token-storage', () => ({
  getAccessToken: jest.fn(),
}));
jest.mock('src/modules/auth/shared/post-auth-route', () => ({
  resolvePostAuth: jest.fn(),
}));
jest.mock('src/modules/auth/shared/post-auth-navigate', () => ({
  goToPostAuthStep: jest.fn(),
}));
const {getAccessToken} = require('src/config/storage/token-storage') as {
  getAccessToken: jest.Mock<() => Promise<string | null>>;
};
const {resolvePostAuth} =
  require('src/modules/auth/shared/post-auth-route') as {
    resolvePostAuth: jest.Mock<(...args: any[]) => Promise<any>>;
  };
const {goToPostAuthStep} =
  require('src/modules/auth/shared/post-auth-navigate') as {
    goToPostAuthStep: jest.Mock;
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

const launch = async () => {
  const navigation = makeNavigation();
  const hook = renderHook(() => useSimpleLogin({navigation, route: baseRoute}));
  await act(async () => {});
  return {navigation, ...hook};
};

beforeEach(() => {
  jest.clearAllMocks();
  getAccessToken.mockResolvedValue(null);
});

it('stops checking straight away when there is no saved session', async () => {
  const {result} = await launch();

  expect(result.current.checkingSession).toBe(false);
  expect(resolvePostAuth).not.toHaveBeenCalled();
  expect(goToPostAuthStep).not.toHaveBeenCalled();
});

it('is checking until the saved session has been resolved', async () => {
  getAccessToken.mockResolvedValue('token');
  resolvePostAuth.mockReturnValue(new Promise(() => {}));

  const {result} = await launch();

  expect(result.current.checkingSession).toBe(true);
});

it.each(['virtues', 'devices', 'done'])(
  'resets away on relaunch when resolved to %s',
  async step => {
    getAccessToken.mockResolvedValue('token');
    resolvePostAuth.mockResolvedValue({step});

    const {result, navigation} = await launch();

    expect(resolvePostAuth).toHaveBeenCalledWith();
    expect(goToPostAuthStep).toHaveBeenCalledWith(
      navigation,
      {step},
      {reset: true},
    );
    // The screen is being replaced, so it doesn't flash its buttons.
    expect(result.current.checkingSession).toBe(true);
  },
);

it('shows the landing screen when the saved session is signed out', async () => {
  getAccessToken.mockResolvedValue('token');
  resolvePostAuth.mockResolvedValue({step: 'signedOut'});

  const {result} = await launch();

  expect(result.current.checkingSession).toBe(false);
});

it('shows the landing screen when the saved session cannot be read', async () => {
  jest.spyOn(console, 'log').mockImplementationOnce(() => {});
  getAccessToken.mockRejectedValue(new Error('keychain'));

  const {result} = await launch();

  expect(result.current.checkingSession).toBe(false);
});

it('navigates to the dedicated email-login screen from the "Log in" link', async () => {
  const {result, navigation} = await launch();

  act(() => {
    result.current.goToEmailLogin();
  });

  expect(navigation.navigate).toHaveBeenCalledWith(
    navigationScreenNames.emailLogin,
  );
});

it('goes to Sign Up from "Get Started"', async () => {
  const {result, navigation} = await launch();

  act(() => {
    result.current.handleGetStarted();
  });

  expect(navigation.navigate).toHaveBeenCalledWith({
    name: navigationScreenNames.signUp,
    params: {source: 'auth'},
  });
});
