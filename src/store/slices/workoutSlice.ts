import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { workoutRepository } from '@/database';
import {
  ActivityType,
  GPSLocationData,
  RoutePoint,
  TodayRunSummary,
  Workout,
} from '@/types/workout';
import {
  calculateCaloriesBurned,
  calculatePaceSecPerKm,
} from '@/utils/formatters';

export interface ActiveWorkoutSession {
  workoutId: string;
  title: string;
  activityType: ActivityType;
  startedAt: number;
  elapsedSec: number;
  movingDurationSec: number;
  lastMovementAt: number | null;
  distanceMeters: number;
  currentSpeedKmh: number;
  maxSpeedKmh: number;
  averageSpeedKmh: number;
  calories: number;
  currentLocation: GPSLocationData | null;
  routePoints: RoutePoint[];
  isTracking: boolean;
  isPaused: boolean;
  error: string | null;
}

interface WorkoutState {
  workouts: Workout[];
  selectedWorkoutId: string | null;
  todaySummary: TodayRunSummary;
  activeSession: ActiveWorkoutSession | null;
  recoverableWorkout: Workout | null;
  loading: boolean;
  saving: boolean;
  error: string | null;
}

const initialState: WorkoutState = {
  workouts: [],
  selectedWorkoutId: null,
  todaySummary: {
    distanceMeters: 0,
    durationSec: 0,
    avgSpeedKmh: 0,
    workoutCount: 0,
  },
  activeSession: null,
  recoverableWorkout: null,
  loading: false,
  saving: false,
  error: null,
};

export const fetchWorkouts = createAsyncThunk<Workout[]>(
  'workout/fetchAll',
  async () => {
    return workoutRepository.getAllCompletedWorkouts();
  }
);

export const fetchTodaySummary = createAsyncThunk<TodayRunSummary>(
  'workout/fetchTodaySummary',
  async () => {
    return workoutRepository.getTodaySummary();
  }
);

export const checkRecoverableWorkout = createAsyncThunk<Workout | null>(
  'workout/checkRecoverable',
  async () => {
    return workoutRepository.getLatestInProgressWorkout();
  }
);

export const saveCompletedWorkout = createAsyncThunk<Workout, Workout>(
  'workout/saveCompleted',
  async workout => {
    return workoutRepository.completeWorkout(workout);
  }
);

export const deleteWorkoutById = createAsyncThunk<string, string>(
  'workout/deleteById',
  async id => {
    await workoutRepository.deleteWorkout(id);
    return id;
  }
);

export const discardWorkoutById = createAsyncThunk<string, string>(
  'workout/discardById',
  async id => {
    await workoutRepository.discardWorkout(id);
    return id;
  }
);

export const saveWorkoutMoment = createAsyncThunk<
  Workout | null,
  { workoutId: string; momentImageUri: string }
>('workout/saveMoment', async ({ workoutId, momentImageUri }) => {
  return workoutRepository.attachMomentToWorkout(workoutId, momentImageUri);
});

const workoutSlice = createSlice({
  name: 'workout',
  initialState,
  reducers: {
    selectWorkout(state, action: PayloadAction<string | null>) {
      state.selectedWorkoutId = action.payload;
    },
    startActiveSession(
      state,
      action: PayloadAction<{
        workoutId: string;
        title: string;
        activityType?: ActivityType;
        startedAt: number;
        routePoints?: RoutePoint[];
        distanceMeters?: number;
        elapsedSec?: number;
        maxSpeedKmh?: number;
      }>
    ) {
      const {
        workoutId,
        title,
        activityType = 'run',
        startedAt,
        routePoints = [],
        distanceMeters = 0,
        elapsedSec = 0,
        maxSpeedKmh = 0,
      } = action.payload;

      const initialMovingSec = distanceMeters >= 10 ? elapsedSec : 0;
      state.activeSession = {
        workoutId,
        title,
        activityType,
        startedAt,
        elapsedSec,
        movingDurationSec: initialMovingSec,
        lastMovementAt: null,
        distanceMeters,
        currentSpeedKmh: 0,
        maxSpeedKmh,
        averageSpeedKmh:
          initialMovingSec > 0 && distanceMeters >= 10
            ? distanceMeters / 1000 / (initialMovingSec / 3600)
            : 0,
        calories: calculateCaloriesBurned(distanceMeters, initialMovingSec),
        currentLocation: null,
        routePoints,
        isTracking: true,
        isPaused: false,
        error: null,
      };
      state.recoverableWorkout = null;
      state.selectedWorkoutId = null;
    },
    setCurrentGPSLocation(
      state,
      action: PayloadAction<{
        location: GPSLocationData;
        smoothedSpeedKmh: number;
        nowMs?: number;
      }>
    ) {
      if (!state.activeSession) return;
      const { location, smoothedSpeedKmh, nowMs = Date.now() } = action.payload;
      const safeSpeedKmh = Math.max(0, smoothedSpeedKmh);
      state.activeSession.currentLocation = location;
      state.activeSession.currentSpeedKmh = safeSpeedKmh;
      if (safeSpeedKmh > 0) {
        state.activeSession.lastMovementAt = nowMs;
        state.activeSession.maxSpeedKmh = Math.max(
          state.activeSession.maxSpeedKmh,
          safeSpeedKmh
        );
      }
    },
    resetStationarySpeed(state) {
      if (!state.activeSession) return;
      state.activeSession.currentSpeedKmh = 0;
    },
    appendRoutePointToSession(
      state,
      action: PayloadAction<{
        point: RoutePoint;
        segmentDistanceMeters: number;
        weightKg?: number;
        nowMs?: number;
      }>
    ) {
      if (!state.activeSession) return;
      const {
        point,
        segmentDistanceMeters,
        weightKg = 70,
        nowMs = Date.now(),
      } = action.payload;
      state.activeSession.routePoints.push(point);
      state.activeSession.distanceMeters += segmentDistanceMeters;

      if (segmentDistanceMeters > 0) {
        state.activeSession.lastMovementAt = nowMs;
        if (state.activeSession.movingDurationSec === 0) {
          state.activeSession.movingDurationSec = 1;
        }
      }

      const movingHours = state.activeSession.movingDurationSec / 3600;
      state.activeSession.averageSpeedKmh =
        state.activeSession.distanceMeters >= 10 && movingHours > 0
          ? state.activeSession.distanceMeters / 1000 / movingHours
          : 0;

      state.activeSession.calories = calculateCaloriesBurned(
        state.activeSession.distanceMeters,
        state.activeSession.movingDurationSec,
        weightKg
      );
    },
    tickActiveSessionElapsed(
      state,
      action: PayloadAction<{ weightKg?: number; nowMs?: number } | undefined>
    ) {
      if (
        !state.activeSession ||
        !state.activeSession.isTracking ||
        state.activeSession.isPaused
      ) {
        return;
      }
      const weightKg = action.payload?.weightKg ?? 70;
      const nowMs = action.payload?.nowMs ?? Date.now();
      state.activeSession.elapsedSec += 1;

      const isRecentlyMoving =
        state.activeSession.lastMovementAt !== null &&
        nowMs - state.activeSession.lastMovementAt <= 3500;

      if (isRecentlyMoving) {
        state.activeSession.movingDurationSec += 1;
      } else {
        state.activeSession.currentSpeedKmh = 0;
      }

      const movingHours = state.activeSession.movingDurationSec / 3600;
      state.activeSession.averageSpeedKmh =
        state.activeSession.distanceMeters >= 10 && movingHours > 0
          ? state.activeSession.distanceMeters / 1000 / movingHours
          : 0;

      state.activeSession.calories = calculateCaloriesBurned(
        state.activeSession.distanceMeters,
        state.activeSession.movingDurationSec,
        weightKg
      );
    },
    setActiveTrackingPaused(state, action: PayloadAction<boolean>) {
      if (!state.activeSession) return;
      state.activeSession.isPaused = action.payload;
      state.activeSession.isTracking = !action.payload;
      if (action.payload) {
        state.activeSession.currentSpeedKmh = 0;
      }
    },
    setActiveTrackingError(state, action: PayloadAction<string | null>) {
      if (state.activeSession) {
        state.activeSession.error = action.payload;
      } else {
        state.error = action.payload;
      }
    },
    clearActiveSession(state) {
      state.activeSession = null;
    },
    clearRecoverableWorkout(state) {
      state.recoverableWorkout = null;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchWorkouts.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWorkouts.fulfilled, (state, action) => {
        state.loading = false;
        state.workouts = action.payload;
      })
      .addCase(fetchWorkouts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to fetch workouts';
      })
      .addCase(fetchTodaySummary.fulfilled, (state, action) => {
        state.todaySummary = action.payload;
      })
      .addCase(checkRecoverableWorkout.fulfilled, (state, action) => {
        state.recoverableWorkout = action.payload;
      })
      .addCase(saveCompletedWorkout.pending, state => {
        state.saving = true;
      })
      .addCase(saveCompletedWorkout.fulfilled, (state, action) => {
        state.saving = false;
        state.activeSession = null;
        state.workouts = [
          action.payload,
          ...state.workouts.filter(w => w.id !== action.payload.id),
        ];
        state.selectedWorkoutId = action.payload.id;
      })
      .addCase(saveCompletedWorkout.rejected, (state, action) => {
        state.saving = false;
        state.error = action.error.message ?? 'Failed to save workout';
      })
      .addCase(deleteWorkoutById.fulfilled, (state, action) => {
        state.workouts = state.workouts.filter(w => w.id !== action.payload);
        if (state.selectedWorkoutId === action.payload) {
          state.selectedWorkoutId = state.workouts[0]?.id ?? null;
        }
      })
      .addCase(discardWorkoutById.fulfilled, state => {
        state.activeSession = null;
        state.recoverableWorkout = null;
      })
      .addCase(saveWorkoutMoment.fulfilled, (state, action) => {
        const updated = action.payload;
        if (!updated) return;
        state.workouts = state.workouts.map(w =>
          w.id === updated.id ? updated : w
        );
      });
  },
});

export const buildCompletedWorkoutFromSession = (
  session: ActiveWorkoutSession,
  weightKg = 70
): Workout => {
  const now = Date.now();
  const durationSec = Math.max(1, session.elapsedSec);
  const effectiveMovingSec =
    session.movingDurationSec > 0 ? session.movingDurationSec : durationSec;
  const hasRealDistance = session.distanceMeters >= 10;
  const avgSpeedKmh =
    hasRealDistance && effectiveMovingSec > 0
      ? session.distanceMeters / 1000 / (effectiveMovingSec / 3600)
      : 0;

  return {
    id: session.workoutId,
    title: session.title,
    activityType: session.activityType,
    startedAt: session.startedAt,
    endedAt: now,
    durationSec,
    distanceMeters: hasRealDistance ? session.distanceMeters : 0,
    avgSpeedKmh,
    maxSpeedKmh: hasRealDistance ? session.maxSpeedKmh : 0,
    avgPaceSecPerKm: hasRealDistance
      ? calculatePaceSecPerKm(session.distanceMeters, effectiveMovingSec)
      : 0,
    calories: calculateCaloriesBurned(
      session.distanceMeters,
      effectiveMovingSec,
      weightKg
    ),
    routePoints: session.routePoints,
    status: 'completed',
    syncStatus: 'pending',
    createdAt: session.startedAt,
    updatedAt: now,
  };
};

export const {
  selectWorkout,
  startActiveSession,
  setCurrentGPSLocation,
  resetStationarySpeed,
  appendRoutePointToSession,
  tickActiveSessionElapsed,
  setActiveTrackingPaused,
  setActiveTrackingError,
  clearActiveSession,
  clearRecoverableWorkout,
} = workoutSlice.actions;

export default workoutSlice.reducer;
