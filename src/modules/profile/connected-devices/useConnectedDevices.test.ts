import {jest, it, expect, beforeEach} from '@jest/globals';
import {renderHook, act} from '@testing-library/react-native';
import useConnectedDevices from './useConnectedDevices';
import {TOAST_SAVE_ERROR_CONFIG} from 'src/consts/constants';

jest.mock('react-native-toast-message', () => ({
  __esModule: true,
  default: {show: jest.fn()},
}));

let mockQuery: {
  data?: {answered: boolean; interested: string[]};
  isError: boolean;
  isFetching: boolean;
  refetch: () => void;
};
const mockUnwrap = jest.fn<() => Promise<unknown>>();
const mockSave = jest.fn((_body: unknown) => ({unwrap: mockUnwrap}));
jest.mock('src/store/api/api', () => ({
  useGetIntegrationsQuery: () => mockQuery,
  useSaveIntegrationsMutation: () => [mockSave],
}));

const Toast = require('react-native-toast-message').default;

const refetch = jest.fn();
const loading = {isError: false, isFetching: true, refetch};
const failed = {isError: true, isFetching: false, refetch};
const loaded = (interested: string[]) => ({
  data: {answered: true, interested},
  isError: false,
  isFetching: false,
  refetch,
});

const setup = () => {
  const navigation = {
    navigate: jest.fn(),
    goBack: jest.fn(),
    push: jest.fn(),
    dispatch: jest.fn(),
    reset: jest.fn(),
    setOptions: jest.fn(),
  };
  const route = {key: 'k', name: 'ConnectedDevices'};
  const hook = renderHook(() => useConnectedDevices({navigation, route}));
  return {navigation, ...hook};
};

beforeEach(() => {
  jest.clearAllMocks();
  mockUnwrap.mockResolvedValue({});
});

it('pre-fills the saved answer once it has loaded', () => {
  mockQuery = loading;
  const {result, rerender} = setup();
  expect(result.current.selected).toEqual([]);
  expect(result.current.canSave).toBe(false);

  mockQuery = loaded(['coros']);
  rerender({});

  expect(result.current.selected).toEqual(['coros']);
  expect(result.current.canSave).toBe(true);
});

it('saves what is checked and goes back', async () => {
  mockQuery = loaded(['coros']);
  const {result, navigation} = setup();
  act(() => result.current.toggleProvider('garmin'));

  await act(async () => {
    await result.current.onSave();
  });

  expect(mockSave).toHaveBeenCalledWith({interested: ['coros', 'garmin']});
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
});

it('saves an empty selection', async () => {
  mockQuery = loaded(['garmin']);
  const {result} = setup();
  act(() => result.current.toggleProvider('garmin'));

  await act(async () => {
    await result.current.onSave();
  });

  expect(mockSave).toHaveBeenCalledWith({interested: []});
});

it('cannot save when loading failed, and offers a retry', async () => {
  mockQuery = failed;
  const {result} = setup();
  expect(result.current.loadFailed).toBe(true);
  expect(result.current.canSave).toBe(false);

  await act(async () => {
    await result.current.onSave();
  });
  expect(mockSave).not.toHaveBeenCalled();

  act(() => {
    result.current.retry();
  });
  expect(refetch).toHaveBeenCalledTimes(1);
});

it('shows a toast and stays when saving fails', async () => {
  jest.spyOn(console, 'error').mockImplementationOnce(() => {});
  mockQuery = loaded([]);
  mockUnwrap.mockRejectedValue(new Error('offline'));
  const {result, navigation} = setup();

  await act(async () => {
    await result.current.onSave();
  });

  expect(Toast.show).toHaveBeenCalledWith(TOAST_SAVE_ERROR_CONFIG);
  expect(navigation.goBack).not.toHaveBeenCalled();
});
