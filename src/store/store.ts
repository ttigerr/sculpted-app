import {
  configureStore,
  combineReducers,
  createListenerMiddleware,
  isAnyOf,
} from '@reduxjs/toolkit';
import {
  persistReducer,
  persistStore,
  createTransform,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import authReducer, {logout, setUserData} from './slices/auth/authSlice';
import {api} from './api/api';
import {AuthState} from 'src/utils/types';

// Strip the access token (and derived timestamp) from the persisted auth
// slice. Session tokens live only in the Keychain/Keystore (see
// token-storage.ts), never in unencrypted on-disk JSON.
const authPersistTransform = createTransform(
  (inboundState: AuthState) => {
    const persisted: Partial<AuthState> = {...inboundState};
    delete persisted.token;
    delete persisted.tokenStartDate;
    return persisted;
  },
  (outboundState: Partial<AuthState>): AuthState =>
    ({...outboundState, token: null, tokenStartDate: null} as AuthState),
  {whitelist: ['auth']},
);

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['auth'],
  transforms: [authPersistTransform],
};

// Only `auth` is persisted (see whitelist above); compass and tasks always
// come from the API through the RTK Query cache.
export const rootReducer = combineReducers({
  auth: authReducer,
  [api.reducerPath]: api.reducer,
});
// redux-persist's inferred preloadedState generic doesn't line up with
// configureStore's stricter signature in RTK 2.x. The runtime behavior is
// correct; casting through unknown quiets the type mismatch.
const persistedReducer = persistReducer(
  persistConfig,
  rootReducer as unknown as Parameters<typeof persistReducer>[1],
) as unknown as typeof rootReducer;

// A sign-in or sign-out starts from an empty API cache, so one user never
// sees another user's compass or tasks.
const sessionListener = createListenerMiddleware();
sessionListener.startListening({
  matcher: isAnyOf(logout, setUserData),
  effect: (action, {dispatch}) => {
    // setUserData without a token is a profile edit, not a new session.
    if (setUserData.match(action) && action.payload.token === undefined) {
      return;
    }
    dispatch(api.util.resetApiState());
  },
});

export const setupStore = (reducer: typeof rootReducer = rootReducer) =>
  configureStore({
    reducer,
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: {
          ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        },
      })
        .prepend(sessionListener.middleware)
        .concat(api.middleware),
  });

export const store = setupStore(persistedReducer);

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = typeof store.dispatch;
