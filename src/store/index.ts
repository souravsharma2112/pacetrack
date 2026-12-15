import { configureStore } from '@reduxjs/toolkit';
import workoutReducer from './slices/workoutSlice';
import statsReducer from './slices/statsSlice';
import userReducer from './slices/userSlice';
import syncReducer from './slices/syncSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    workout: workoutReducer,
    stats: statsReducer,
    user: userReducer,
    sync: syncReducer,
    ui: uiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
