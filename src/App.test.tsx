jest.mock('@env', () => ({}));
jest.mock('@theme', () => ({theme: {}}));
jest.mock('./consts/constants', () => ({
  SPLASH_SCREEN_DURATION: 2000,
  IOS: false,
  ANDROID: true,
}));
jest.mock('react-native-paper', () => ({
  PaperProvider: ({children}: any) => children,
}));
jest.mock('react-native-gesture-handler', () => ({
  GestureHandlerRootView: ({children, style: _style}: any) => children,
}));
jest.mock('react-redux', () => ({Provider: ({children}: any) => children}));
jest.mock('redux-persist/integration/react', () => ({
  PersistGate: ({children}: any) => children,
}));
jest.mock('./store/store', () => ({store: {}, persistor: {}}));
jest.mock('./config/api/context/app-context', () => ({
  AppProvider: ({children}: any) => children,
}));
jest.mock('./navigation/main-navigation', () => () => null);
jest.mock('./modules/core/splash', () => ({
  __esModule: true,
  default: ({onAnimationFinished: _onAnimationFinished}: any) => null,
}));

import React from 'react';
import {act, create} from 'react-test-renderer';
import App from './App';

const SPLASH_DURATION = 2000;

describe('App splash timer cleanup (PERF-3)', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('cancels the splash timer when the component unmounts', () => {
    const clearTimeoutSpy = jest
      .spyOn(global, 'clearTimeout')
      .mockImplementation(jest.fn());

    let renderer: any;
    act(() => {
      renderer = create(React.createElement(App));
    });

    act(() => {
      renderer.unmount();
    });

    // The effect cleanup must call clearTimeout with the timer id.
    expect(clearTimeoutSpy).toHaveBeenCalled();

    // Advancing past the splash duration must not cause any errors.
    act(() => {
      jest.advanceTimersByTime(SPLASH_DURATION + 100);
    });

    clearTimeoutSpy.mockRestore();
  });
});
