import {jest, it, expect, beforeEach, afterEach} from '@jest/globals';
import {resolvePostAuth} from './post-auth-route';

const mockUnwraps: Record<string, jest.Mock<() => Promise<unknown>>> = {
  getVirtues: jest.fn<() => Promise<unknown>>(),
  getIntegrations: jest.fn<() => Promise<unknown>>(),
};

jest.mock('src/store/api/api', () => ({
  api: {
    endpoints: {
      getVirtues: {initiate: () => 'getVirtues'},
      getIntegrations: {initiate: () => 'getIntegrations'},
    },
  },
}));
jest.mock('src/store/store', () => ({
  store: {
    dispatch: (name: string) => ({unwrap: () => mockUnwraps[name]()}),
  },
}));
jest.mock('src/config/storage/token-storage', () => ({
  getAccessToken: jest.fn(),
}));

const {getAccessToken} = require('src/config/storage/token-storage') as {
  getAccessToken: jest.Mock<() => Promise<string | null>>;
};

const virtues = mockUnwraps.getVirtues;
const integrations = mockUnwraps.getIntegrations;
const answered = {answered: true, interested: []};
const unanswered = {answered: false, interested: []};
const saved = {virtues: ['A', 'B', 'C']};

beforeEach(() => {
  jest.clearAllMocks();
  getAccessToken.mockResolvedValue('token');
  virtues.mockResolvedValue(saved);
  integrations.mockResolvedValue(answered);
});

afterEach(() => {
  jest.useRealTimers();
});

it('sends a user with no virtues to onboarding without refetching virtues', async () => {
  integrations.mockResolvedValue(unanswered);

  await expect(resolvePostAuth({virtuesMissing: true})).resolves.toEqual({
    step: 'virtues',
    devicesAnswered: false,
  });
  expect(virtues).not.toHaveBeenCalled();
  expect(integrations).toHaveBeenCalledTimes(1);
});

it('reports an already answered devices step along with missing virtues', async () => {
  virtues.mockResolvedValue({virtues: []});

  await expect(resolvePostAuth()).resolves.toEqual({
    step: 'virtues',
    devicesAnswered: true,
  });
});

it('sends a user with virtues but no devices answer to the devices step', async () => {
  integrations.mockResolvedValue(unanswered);

  await expect(resolvePostAuth()).resolves.toEqual({
    step: 'devices',
    devicesAnswered: false,
  });
});

it('is done when both are complete', async () => {
  await expect(resolvePostAuth()).resolves.toEqual({
    step: 'done',
    devicesAnswered: true,
  });
  await expect(resolvePostAuth({virtuesMissing: false})).resolves.toEqual({
    step: 'done',
    devicesAnswered: true,
  });
});

it('fails open when the devices check fails', async () => {
  integrations.mockRejectedValue({status: 'FETCH_ERROR'});

  await expect(resolvePostAuth()).resolves.toEqual({step: 'done'});
});

it('still checks devices when the virtues check fails on relaunch', async () => {
  virtues.mockRejectedValue({status: 'FETCH_ERROR'});
  integrations.mockResolvedValue(unanswered);

  await expect(resolvePostAuth()).resolves.toEqual({
    step: 'devices',
    devicesAnswered: false,
  });
});

it('fails open when both checks fail but the session is still there', async () => {
  virtues.mockRejectedValue({status: 401});
  integrations.mockRejectedValue({status: 'FETCH_ERROR'});

  await expect(resolvePostAuth()).resolves.toEqual({step: 'done'});
});

it('reports signedOut when the session is gone on relaunch', async () => {
  virtues.mockRejectedValue({status: 401});
  integrations.mockRejectedValue({status: 401});
  getAccessToken.mockResolvedValue(null);

  await expect(resolvePostAuth()).resolves.toEqual({step: 'signedOut'});
});

it('never reports signedOut after an explicit login', async () => {
  integrations.mockRejectedValue({status: 401});
  getAccessToken.mockResolvedValue(null);

  await expect(resolvePostAuth({virtuesMissing: false})).resolves.toEqual({
    step: 'done',
  });
});

it('never throws', async () => {
  jest.spyOn(console, 'log').mockImplementationOnce(() => {});
  virtues.mockRejectedValue(new Error('x'));
  getAccessToken.mockRejectedValue(new Error('keychain'));

  await expect(resolvePostAuth()).resolves.toEqual({step: 'done'});
});

it('gives up after 5 seconds and fails open', async () => {
  jest.useFakeTimers();
  virtues.mockResolvedValue({virtues: []});
  integrations.mockReturnValue(new Promise(() => {}));
  const done = jest.fn();
  resolvePostAuth().then(done);

  await jest.advanceTimersByTimeAsync(4999);
  expect(done).not.toHaveBeenCalled();

  await jest.advanceTimersByTimeAsync(1);
  // Even the virtues answer that did arrive is ignored after a timeout.
  expect(done).toHaveBeenCalledWith({step: 'done'});
});

it('keeps what the login response said when the devices check times out', async () => {
  jest.useFakeTimers();
  integrations.mockReturnValue(new Promise(() => {}));
  const result = resolvePostAuth({virtuesMissing: true});

  await jest.advanceTimersByTimeAsync(5000);

  await expect(result).resolves.toEqual({step: 'virtues'});
});
