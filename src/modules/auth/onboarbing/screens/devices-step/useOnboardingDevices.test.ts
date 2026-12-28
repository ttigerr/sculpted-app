import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useOnboardingDevices from './useOnboardingDevices';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';
import {
  TOAST_DEVICE_REQUIRED_CONFIG,
  TOAST_SAVE_ERROR_CONFIG,
} from 'src/consts/constants';

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));

const mockUnwrap = jest.fn<() => Promise<unknown>>();
const mockSave = jest.fn((_body: unknown) => ({unwrap: mockUnwrap}));
jest.mock('src/store/api/api', () => ({
  useSaveIntegrationsMutation: () => [mockSave],
}));

let mockOnFocus: () => void = () => {};
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: (callback: () => void) => {
    mockOnFocus = callback;
  },
}));

const Toast = require('react-native-toast-message').default;

const makeNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
});

const baseRoute = {
  params: {source: 'auth'},
  key: 'k',
  name: 'OnboardingDevicesStep',
} as const;

const reminderStep = {
  name: navigationScreenNames.onboardingSecondStep,
  params: {source: 'auth'},
};

const setup = () => {
  const navigation = makeNavigation();
  const hook = renderHook(() =>
    useOnboardingDevices({navigation, route: baseRoute}),
  );
  return {navigation, ...hook};
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUnwrap.mockResolvedValue({});
});

it('starts with nothing selected and toggles both providers', () => {
  const {result} = setup();
  expect(result.current.selected).toEqual([]);

  act(() => result.current.toggleProvider('garmin'));
  act(() => result.current.toggleProvider('coros'));
  expect(result.current.selected).toEqual(['garmin', 'coros']);

  act(() => result.current.toggleProvider('garmin'));
  expect(result.current.selected).toEqual(['coros']);
});

it('saves the selection and then goes to the reminder step', async () => {
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(mockSave).toHaveBeenCalledWith({interested: ['garmin']});
  expect(navigation.navigate).toHaveBeenCalledWith(reminderStep);
});

it('makes no request when Continue is tapped with nothing selected', async () => {
  const {result, navigation} = setup();

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(mockSave).not.toHaveBeenCalled();
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(Toast.show).toHaveBeenCalledWith(TOAST_DEVICE_REQUIRED_CONFIG);
});

it('shows a toast and stays when saving fails', async () => {
  jest.spyOn(console, 'error').mockImplementationOnce(() => {});
  mockUnwrap.mockRejectedValue(new Error('offline'));
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('coros'));

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(Toast.show).toHaveBeenCalledWith(TOAST_SAVE_ERROR_CONFIG);
  expect(navigation.navigate).not.toHaveBeenCalled();
  expect(result.current.isSaving).toBe(false);
});

it('ignores extra taps while Continue is saving', async () => {
  let finish: (value: unknown) => void = () => {};
  mockUnwrap.mockReturnValue(new Promise(resolve => (finish = resolve)));
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  let pending: Promise<void> | undefined;
  act(() => {
    pending = result.current.onSubmit();
  });
  expect(result.current.isSaving).toBe(true);

  act(() => {
    result.current.onSubmit();
    result.current.onSkip();
  });
  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).not.toHaveBeenCalled();

  await act(async () => {
    finish({});
    await pending;
  });
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
});

it('does not navigate if the user left before the save finished', async () => {
  let finish: (value: unknown) => void = () => {};
  mockUnwrap.mockReturnValue(new Promise(resolve => (finish = resolve)));
  const {result, navigation, unmount} = setup();
  act(() => result.current.toggleProvider('garmin'));

  let pending: Promise<void> | undefined;
  act(() => {
    pending = result.current.onSubmit();
  });
  unmount();

  await act(async () => {
    finish({});
    await pending;
  });
  expect(navigation.navigate).not.toHaveBeenCalled();
});

it('skips straight to the reminder step and saves no interest', () => {
  const {result, navigation} = setup();

  act(() => result.current.onSkip());

  expect(navigation.navigate).toHaveBeenCalledWith(reminderStep);
  expect(mockSave).toHaveBeenCalledWith({interested: []});
  expect(mockUnwrap).not.toHaveBeenCalled();
  expect(Toast.show).not.toHaveBeenCalled();
});

it('ignores Skip while a Continue save is in flight', async () => {
  let finish: (value: unknown) => void = () => {};
  mockUnwrap.mockReturnValue(new Promise(resolve => (finish = resolve)));
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  let pending: Promise<void> | undefined;
  act(() => {
    pending = result.current.onSubmit();
  });
  act(() => result.current.onSkip());

  await act(async () => {
    finish({});
    await pending;
  });
  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(mockSave).toHaveBeenCalledWith({interested: ['garmin']});
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
});

it('ignores Skip after Continue has saved', async () => {
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  await act(async () => {
    await result.current.onSubmit();
  });
  act(() => result.current.onSkip());

  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
});

it('ignores Continue and repeat Skip after Skip has started a save', async () => {
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  await act(async () => {
    result.current.onSkip();
    await result.current.onSubmit();
    result.current.onSkip();
  });

  expect(mockSave).toHaveBeenCalledTimes(1);
  expect(mockSave).toHaveBeenCalledWith({interested: []});
  expect(navigation.navigate).toHaveBeenCalledTimes(1);
});

it('still allows Skip after a failed Continue save', async () => {
  jest.spyOn(console, 'error').mockImplementationOnce(() => {});
  mockUnwrap.mockRejectedValue(new Error('offline'));
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  await act(async () => {
    await result.current.onSubmit();
  });
  act(() => result.current.onSkip());

  expect(navigation.navigate).toHaveBeenCalledWith(reminderStep);
});

it('works again when the user comes back to the screen', async () => {
  const {result, navigation} = setup();
  act(() => result.current.onSkip());
  act(() => mockOnFocus());
  act(() => result.current.toggleProvider('coros'));

  await act(async () => {
    await result.current.onSubmit();
  });

  expect(mockSave).toHaveBeenLastCalledWith({interested: ['coros']});
  expect(navigation.navigate).toHaveBeenCalledTimes(2);
});
