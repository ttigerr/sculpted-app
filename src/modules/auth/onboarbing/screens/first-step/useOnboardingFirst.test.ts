import {jest, it, expect, beforeEach, describe} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useOnboardingFirstStep from './useOnboardingFirst';
import {navigationScreenNames} from 'src/utils/navigation-screen-names';

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));

jest.mock('src/config/api/services/compass-service', () => ({
  compassService: {
    getUserCompass: jest.fn(),
    postCompass: jest.fn(async () => ({})),
  },
}));

const {compassService} = require('src/config/api/services/compass-service') as {
  compassService: {
    getUserCompass: ReturnType<typeof jest.fn<(...args: any[]) => any>>;
    postCompass: ReturnType<typeof jest.fn<(...args: any[]) => any>>;
  };
};

const makeNavigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  push: jest.fn(),
  dispatch: jest.fn(),
  reset: jest.fn(),
  setOptions: jest.fn(),
});

const VIRTUES = ['Courage', 'Wisdom', 'Justice'];
const baseRoute = {
  params: {source: 'auth'},
  key: 'k',
  name: 'OnboardingFirstStep',
} as const;

beforeEach(() => {
  jest.clearAllMocks();
  compassService.getUserCompass.mockResolvedValue([]);
  compassService.postCompass.mockResolvedValue({});
});

describe('useOnboardingFirstStep onSubmit', () => {
  it('creates a compass entry and navigates when no entry exists for today', async () => {
    const navigation = makeNavigation();
    const {result} = renderHook(() =>
      useOnboardingFirstStep({navigation, route: baseRoute}),
    );

    // Toggle each chip separately so each state update is committed before the next call.
    for (const v of VIRTUES) {
      act(() => {
        result.current.toggleChip(v);
      });
    }

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(compassService.postCompass).toHaveBeenCalledTimes(1);
    expect(compassService.postCompass.mock.calls[0][0]).toMatchObject({
      virtue1: 'Courage',
      virtue2: 'Wisdom',
      virtue3: 'Justice',
    });
    expect(navigation.navigate).toHaveBeenCalledWith({
      name: navigationScreenNames.onboardingDevicesStep,
      params: {source: 'auth'},
    });
  });

  it('skips postCompass and still navigates to the devices step when today entry already exists', async () => {
    // The 07ad282 fix: a same-day re-entry (isNewUser=true but today's entry exists)
    // previously showed a toast and returned, leaving the user stuck on step 1.
    // After the fix, the existing entry is preserved and navigation onwards always happens.
    compassService.getUserCompass.mockResolvedValue([
      {
        id: 1,
        creationDate: '2026-12-17',
        virtue1: 'Courage',
        virtue1Score: 7,
        virtue2: 'Wisdom',
        virtue2Score: 8,
        virtue3: 'Justice',
        virtue3Score: 9,
        virtue3Note: '',
        overallScore: 80,
      },
    ]);

    const navigation = makeNavigation();
    const {result} = renderHook(() =>
      useOnboardingFirstStep({navigation, route: baseRoute}),
    );

    for (const v of VIRTUES) {
      act(() => {
        result.current.toggleChip(v);
      });
    }

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(compassService.postCompass).not.toHaveBeenCalled();
    expect(navigation.navigate).toHaveBeenCalledWith({
      name: navigationScreenNames.onboardingDevicesStep,
      params: {source: 'auth'},
    });
  });

  it.each([
    [true, navigationScreenNames.onboardingSecondStep],
    [false, navigationScreenNames.onboardingDevicesStep],
  ])('with devicesAnswered=%s goes on to %s', async (devicesAnswered, name) => {
    const navigation = makeNavigation();
    const route = {
      ...baseRoute,
      params: {source: 'auth', devicesAnswered},
    };
    const {result} = renderHook(() =>
      useOnboardingFirstStep({navigation, route}),
    );

    for (const v of VIRTUES) {
      act(() => {
        result.current.toggleChip(v);
      });
    }

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(compassService.postCompass).toHaveBeenCalledTimes(1);
    expect(navigation.navigate).toHaveBeenCalledWith({
      name,
      params: {source: 'auth'},
    });
  });

  it('shows a toast and does not navigate when fewer than 3 virtues are selected', async () => {
    const Toast = require('react-native-toast-message').default;
    const navigation = makeNavigation();
    const {result} = renderHook(() =>
      useOnboardingFirstStep({navigation, route: baseRoute}),
    );

    act(() => result.current.toggleChip('Courage'));

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(Toast.show).toHaveBeenCalled();
    expect(navigation.navigate).not.toHaveBeenCalled();
    expect(compassService.getUserCompass).not.toHaveBeenCalled();
  });
});
