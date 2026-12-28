import {getAccessToken} from 'src/config/storage/token-storage';
import {api} from 'src/store/api/api';
import {store} from 'src/store/store';

export type PostAuthResult = {
  // The first thing the user still has to do.
  step: 'virtues' | 'devices' | 'done' | 'signedOut';
  // Only set when the API confirmed it either way.
  devicesAnswered?: boolean;
};

const CHECK_TIMEOUT_MS = 5000;

async function fetchVirtuesMissing(): Promise<boolean | undefined> {
  const data = await store
    .dispatch(
      api.endpoints.getVirtues.initiate(undefined, {
        subscribe: false,
        forceRefetch: true,
      }),
    )
    .unwrap();
  // No data if the API cache was cleared mid-request (signed out).
  return Array.isArray(data?.virtues) ? data.virtues.length === 0 : undefined;
}

async function fetchDevicesAnswered(): Promise<boolean | undefined> {
  const data = await store
    .dispatch(
      api.endpoints.getIntegrations.initiate(undefined, {
        subscribe: false,
        forceRefetch: true,
      }),
    )
    .unwrap();
  return typeof data?.answered === 'boolean' ? data.answered : undefined;
}

const valueOf = <T>(result?: PromiseSettledResult<T>) =>
  result?.status === 'fulfilled' ? result.value : undefined;

/**
 * Works out where a signed-in user should go. Pass `virtuesMissing` after a
 * login (its response says so); leave it out on app relaunch.
 *
 * Never throws, and fails open: anything that can't be checked counts as
 * complete. The exception is a relaunch whose session turns out to be dead.
 */
export async function resolvePostAuth(
  options: {virtuesMissing?: boolean} = {},
): Promise<PostAuthResult> {
  const isRelaunch = options.virtuesMissing === undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const checks = Promise.allSettled([
      isRelaunch ? fetchVirtuesMissing() : options.virtuesMissing,
      fetchDevicesAnswered(),
    ]);
    const settled = await Promise.race([
      checks,
      new Promise<undefined>(resolve => {
        timer = setTimeout(() => resolve(undefined), CHECK_TIMEOUT_MS);
      }),
    ]);
    // On timeout both are unknown, apart from what the caller told us.
    const virtuesMissing = settled
      ? valueOf(settled[0])
      : options.virtuesMissing;
    const devicesAnswered = valueOf(settled?.[1]);

    // The base query removes the tokens once the server has ended the
    // session. A plain network failure (or a 401 while the refresh endpoint
    // is unreachable) keeps them.
    if (
      isRelaunch &&
      virtuesMissing === undefined &&
      !(await getAccessToken())
    ) {
      return {step: 'signedOut'};
    }
    const known = devicesAnswered === undefined ? {} : {devicesAnswered};
    if (virtuesMissing) {
      return {step: 'virtues', ...known};
    }
    if (devicesAnswered === false) {
      return {step: 'devices', ...known};
    }
    return {step: 'done', ...known};
  } catch (error) {
    console.log('Could not check what is left to complete:', error);
    return {step: options.virtuesMissing ? 'virtues' : 'done'};
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}
