import {configureStore} from '@reduxjs/toolkit';
import {zentaskApi} from './api/api';

// All server state lives in the RTK Query cache. There is no other slice yet.
export const store = configureStore({
  reducer: {
    [zentaskApi.reducerPath]: zentaskApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(zentaskApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
