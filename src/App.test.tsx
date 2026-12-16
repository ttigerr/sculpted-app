jest.mock('@env', () => ({}));
jest.mock('@theme', () => ({theme: {}}));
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
jest.mock('./navigation/main-navigation', () => () => 'main-navigation');

let finishSplash: (() => void) | undefined;
jest.mock('./modules/core/splash', () => ({
  __esModule: true,
  default: ({onAnimationFinished}: any) => {
    finishSplash = onAnimationFinished;
    return 'splash';
  },
}));

import React from 'react';
import {act, create, ReactTestRenderer} from 'react-test-renderer';
import App from './App';

describe('App splash', () => {
  it('shows the splash until its animation finishes, then the app', () => {
    let renderer: ReactTestRenderer | undefined;
    act(() => {
      renderer = create(React.createElement(App));
    });
    expect(renderer!.toJSON()).toBe('splash');

    act(() => finishSplash?.());
    expect(renderer!.toJSON()).toBe('main-navigation');

    act(() => renderer!.unmount());
  });
});
