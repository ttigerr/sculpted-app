// Renders the real screen: the Terms checkbox must block the submit button.
import {jest, it, expect, beforeEach, afterAll} from '@jest/globals';
import React from 'react';
import {act, fireEvent, render} from '@testing-library/react-native';
import {PaperProvider} from 'react-native-paper';
import {theme} from 'src/config/theme';
import SignUp from './index';

jest.mock('react-redux', () => ({useDispatch: () => jest.fn()}));
jest.mock('src/config/auth/neon-auth', () => ({signUpWithEmail: jest.fn()}));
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
// Pulled in by the ui-library index; not used on this screen.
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

const {signUpWithEmail} = require('src/config/auth/neon-auth') as {
  signUpWithEmail: jest.Mock<() => Promise<unknown>>;
};

const navigation = {
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
};

// Everything the form needs, so only the checkbox decides what happens.
const renderFilledForm = () => {
  const screen = render(
    <PaperProvider theme={theme}>
      <SignUp
        navigation={navigation}
        route={{params: {}, key: 'k', name: 'SignUp'}}
      />
    </PaperProvider>,
  );
  const type = (placeholder: string, value: string) =>
    fireEvent.changeText(screen.getByPlaceholderText(placeholder), value);
  type('Enter first name', 'Ann');
  type('Enter last name', 'Lee');
  type('Enter email', 'ann@example.com');
  type('Enter your password', 'Password1');
  type('Re-enter your password', 'Password1');
  return screen;
};

const pickDate = (screen: ReturnType<typeof renderFilledForm>) => {
  const DateSelector = require('src/modules/core/components/date-selector');
  act(() =>
    screen.UNSAFE_getByType(DateSelector).props.onDateChange(new Date(1990, 0)),
  );
};

// The inputs animate; keep their timers from outliving the test run.
jest.useFakeTimers();
afterAll(() => {
  jest.clearAllTimers();
});

beforeEach(() => {
  jest.clearAllMocks();
  signUpWithEmail.mockRejectedValue(new Error('stop here'));
  jest
    .spyOn(require('react-native').Alert, 'alert')
    .mockImplementation(() => {});
});

const tapSubmit = async (screen: ReturnType<typeof renderFilledForm>) => {
  await act(async () => {
    fireEvent.press(screen.getByText('Sign up'));
  });
};

it('makes no request while the terms box is unticked', async () => {
  const screen = renderFilledForm();
  pickDate(screen);
  const CheckBox = require('src/modules/core/ui-library').CheckBox;
  act(() => screen.UNSAFE_getByType(CheckBox).props.onPress());

  await tapSubmit(screen);

  expect(signUpWithEmail).not.toHaveBeenCalled();
});

it('submits once the terms box is ticked', async () => {
  const screen = renderFilledForm();
  pickDate(screen);

  await tapSubmit(screen);

  expect(signUpWithEmail).toHaveBeenCalledTimes(1);
});
