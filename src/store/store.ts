import {configureStore, combineReducers} from '@reduxjs/toolkit';
import {createTransform, FLUSH, PAUSE, PERSIST, persistReducer, persistStore, PURGE, REGISTER, REHYDRATE} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import authReducer from './slices/auth/authSlice';
import tasksReducer from './slices/tasks/tasksSlice';
import { AuthState } from 'src/utils/types';

// Strip the access token (and derived timestamp) from the persisted auth
// slice. The token lives in Keychain and is rehydrated into Redux at startup
// via a bootstrap call. Keeping it out of AsyncStorage avoids writing it to
// unencrypted on-disk JSON.
const authPersistTransform = createTransform(
  (inboundState: AuthState) => {
    const { token, tokenStartDate, ...rest } = inboundState;
    return rest;
  },
  (outboundState: Partial<AuthState>): AuthState =>
    ({ ...outboundState, token: null, tokenStartDate: null } as AuthState),
  { whitelist: ['auth'] },
);

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  whitelist: ['auth'],
  transforms: [authPersistTransform],
};

const rootReducer = combineReducers({auth: authReducer});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
