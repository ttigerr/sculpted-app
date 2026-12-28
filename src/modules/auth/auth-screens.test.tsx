// Renders the real Landing, Login and Sign Up screens and taps through them.
import {jest, it, expect, beforeEach, afterAll} from '@jest/globals';
import React from 'react';
import {act, fireEvent, render} from '@testing-library/react-native';
import {PaperProvider} from 'react-native-paper';
import {theme} from 'src/config/theme';
import {PRIVACY_STATEMENT, TERM_AND_CONDITION} from 'src/consts/constants';
import SimpleLogin from './simple-login/index';
import EmailLogin from './email-login/index';
import SignUp from './sign-up/index';

jest.mock('react-redux', () => {
  const dispatch = jest.fn();
  return {useDispatch: () => dispatch};
});
jest.mock('src/config/auth/neon-auth', () => ({}));
jest.mock('src/config/storage/token-storage', () => ({
  getAccessToken: jest.fn(),
}));
jest.mock('src/modules/auth/shared/post-auth-route', () => ({}));
jest.mock('src/store/api/api', () => ({
  useUpdateProfileMutation: () => [jest.fn()],
}));
jest.mock('react-native-inappbrowser-reborn', () => ({
  __esModule: true,
  default: {isAvailable: jest.fn(), openAuth: jest.fn()},
}));
jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('src/modules/core/ui-library/components/toast', () => ({
  toastConfig: {},
}));
// Pulled in by the ui-library index; not used on these screens.
jest.mock('@rneui/themed', () => ({Slider: () => null}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('src/modules/core/components/wrapper/MainWrapper', () => ({
  __esModule: true,
  default: ({children}: any) => children,
}));
jest.mock('src/modules/core/components/loading-modal', () => () => null);
jest.mock('src/modules/core/components/date-selector', () => () => null);
jest.mock('src/modules/core/components/icon', () => () => null);

const {getAccessToken} = require('src/config/storage/token-storage') as {
  getAccessToken: jest.Mock<() => Promise<string | null>>;
};
const InAppBrowser = require('react-native-inappbrowser-reborn').default;

const navigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
};

const show = async (Screen: React.ComponentType<any>) => {
  const screen = render(
    <PaperProvider theme={theme}>
      <Screen
        navigation={navigation}
        route={{params: {}, key: 'k', name: 'x'}}
      />
    </PaperProvider>,
  );
  await act(async () => {});
  return screen;
};

// The screens animate; keep their timers from outliving the test run.
jest.useFakeTimers();
afterAll(() => {
  jest.clearAllTimers();
});

beforeEach(() => {
  jest.clearAllMocks();
  getAccessToken.mockResolvedValue(null);
});

it('Landing offers Get Started and Log in, without Google or terms', async () => {
  const screen = await show(SimpleLogin);

  expect(screen.queryByText('Continue with Google')).toBeNull();
  expect(screen.queryByText('Terms of Service')).toBeNull();

  fireEvent.press(screen.getByText('Get Started'));
  expect(navigation.navigate).toHaveBeenLastCalledWith({
    name: 'SignUp',
    params: {source: 'auth'},
  });
  fireEvent.press(screen.getByText('Log in'));
  expect(navigation.navigate).toHaveBeenLastCalledWith('EmailLogin');
});

it('Landing hides its buttons while the saved session is checked', async () => {
  getAccessToken.mockReturnValue(new Promise(() => {}));
  const screen = await show(SimpleLogin);

  const actions = screen.getByTestId('landing-actions', {
    includeHiddenElements: true,
  });
  expect(actions.props.pointerEvents).toBe('none');
});

it('Login has a back button, Google and both legal links', async () => {
  const screen = await show(EmailLogin);

  screen.getByText('Continue with Google');
  screen.getByText('or');
  fireEvent.press(screen.getByLabelText('Back'));
  expect(navigation.goBack).toHaveBeenCalledTimes(1);

  await act(async () => {
    fireEvent.press(screen.getByText('Terms of Service'));
    fireEvent.press(screen.getByText('Privacy Policy'));
  });
  expect(InAppBrowser.openAuth.mock.calls.map((call: any) => call[0])).toEqual([
    TERM_AND_CONDITION,
    PRIVACY_STATEMENT,
  ]);
});

it('Sign Up has a back button, a login link and no Google button', async () => {
  const screen = await show(SignUp);

  screen.getByText('Create your account');
  expect(screen.queryByText('Continue with Google')).toBeNull();
  fireEvent.press(screen.getByLabelText('Back'));
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByText('Log in'));
  expect(navigation.navigate).toHaveBeenLastCalledWith(
    expect.objectContaining({name: 'EmailLogin'}),
  );
});
