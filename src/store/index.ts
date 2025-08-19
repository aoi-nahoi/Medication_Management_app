import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import medicationReducer from './slices/medicationSlice';
import scheduleReducer from './slices/scheduleSlice';
import recordReducer from './slices/recordSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    medication: medicationReducer,
    schedule: scheduleReducer,
    record: recordReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
