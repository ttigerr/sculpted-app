import AsyncStorage from '@react-native-async-storage/async-storage';
import {store, persistor} from 'src/store/store';
import {logout} from 'src/store/slices/auth/authSlice';
import {clearTokens} from 'src/config/storage/token-storage';
import {revokeSession} from 'src/config/auth/neon-auth';

// Phone-stored data that belongs to the signed-in user. Cleared on sign-out
// so the next person to sign in on this phone doesn't inherit it.
// Add new keys here whenever a feature starts saving per-user data locally.
const USER_DATA_KEYS = [
  'compass', // pre-API compass entries (see compass-migration.ts)
  'journalReminder',
];

// Ends the Neon Auth session and clears this phone's copy of the user's
// data. Everything saved to the API stays there and comes back on the next
// sign-in.
export async function signOut(): Promise<void> {
  // Needs the refresh token, so it runs before the tokens are cleared. It
  // never throws: signing out must also work offline.
  await revokeSession();
  // Run every step even if one fails, so a single error can't leave
  // tokens or data behind.
  const results = await Promise.allSettled([
    clearTokens(),
    AsyncStorage.multiRemove(USER_DATA_KEYS),
  ]);
  // Also clears the compass/task cache (see store.ts).
  store.dispatch(logout());
  // Write the cleared profile to disk now, not on redux-persist's next tick.
  await persistor.flush();

  const failed = results.find(r => r.status === 'rejected');
  if (failed) {
    console.log(
      'Sign-out cleanup error:',
      (failed as PromiseRejectedResult).reason,
    );
  }
}
