jest.mock('@env', () => ({}));
jest.mock('react-redux', () => ({useDispatch: () => jest.fn()}));
jest.mock('react-native-app-auth', () => ({
  authorize: jest.fn(),
  refresh: jest.fn(),
}));
jest.mock('src/config/auth-config', () => ({authConfig: {}, signUpConfig: {}}));
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(),
}));
jest.mock('src/store/slices/auth/authSlice', () => ({
  setUserData: jest.fn(),
  setToken: jest.fn(),
}));
jest.mock('src/utils/navigation-screen-names', () => ({
  navigationScreenNames: {},
}));

import {renderHook} from '@testing-library/react-native';
import useLogin from './useLogin';

const mockNavigation = {navigate: jest.fn(), goBack: jest.fn()};
const mockRoute = {params: {}};

describe('useLogin form defaults (SEC-3)', () => {
  it('email default is an empty string, not a hardcoded address', () => {
    const {result} = renderHook(() =>
      useLogin({navigation: mockNavigation as any, route: mockRoute as any}),
    );
    // react-hook-form v7 exposes _defaultValues on the control object.
    const defaults = (result.current.control as any)._defaultValues;
    expect(defaults.email).toBe('');
    expect(defaults.email).not.toBe('email@email.com');
  });

  it('password default is an empty string, not a hardcoded credential', () => {
    const {result} = renderHook(() =>
      useLogin({navigation: mockNavigation as any, route: mockRoute as any}),
    );
    const defaults = (result.current.control as any)._defaultValues;
    expect(defaults.password).toBe('');
    expect(defaults.password).not.toBe('Matrix123');
  });
});
