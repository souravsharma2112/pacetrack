import { configureStore } from '@reduxjs/toolkit';
import workoutReducer, {
  appendRoutePointToSession,
  buildCompletedWorkoutFromSession,
  clearActiveSession,
  saveCompletedWorkout,
  saveWorkoutMoment,
  setActiveTrackingPaused,
  setCurrentGPSLocation,
  startActiveSession,
  tickActiveSessionElapsed,
} from '@/store/slices/workoutSlice';
import statsReducer, { setSelectedPeriod } from '@/store/slices/statsSlice';
import userReducer from '@/store/slices/userSlice';
import syncReducer, { setOfflineReady } from '@/store/slices/syncSlice';
import uiReducer, { closeModal, openModal } from '@/store/slices/uiSlice';
import {
  calculateCaloriesBurned,
  calculateElevationGain,
  calculatePaceSecPerKm,
  formatDistanceKm,
  formatDurationCard,
  formatDurationClock,
  formatPace,
} from '@/utils/formatters';

jest.mock('@op-engineering/op-sqlite', () => ({
  open: jest.fn(() => ({
    execute: jest.fn(async () => ({ rows: [], rowsAffected: 0 })),
    transaction: jest.fn(async () => {}),
  })),
}));

const createTestStore = () =>
  configureStore({
    reducer: {
      workout: workoutReducer,
      stats: statsReducer,
      user: userReducer,
      sync: syncReducer,
      ui: uiReducer,
    },
  });

describe('formatters', () => {
  test('formats duration clock and card strings accurately', () => {
    expect(formatDurationClock(0)).toBe('00:00:00');
    expect(formatDurationClock(3661)).toBe('01:01:01');
    expect(formatDurationCard(1692)).toBe('28:12 min');
    expect(formatDurationCard(3660)).toBe('1h 01m');
  });

  test('formats distance and pace accurately', () => {
    expect(formatDistanceKm(5200)).toBe('5.20');
    expect(calculatePaceSecPerKm(5000, 1500)).toBe(300);
    expect(formatPace(325, true)).toBe('5:25 /km');
    expect(formatPace(0)).toBe('--:--');
  });

  test('calculates calories burned only for real movement and scales by speed', () => {
    expect(calculateCaloriesBurned(0, 600, 70)).toBe(0);
    expect(calculateCaloriesBurned(5, 600, 70)).toBe(0);
    expect(calculateCaloriesBurned(5000, 1800, 70)).toBe(363);
    expect(calculateCaloriesBurned(1000, 900, 70)).toBe(53); // 4 km/h walking
  });

  test('calculates elevation gain filtering minor GPS vertical jitter', () => {
    expect(
      calculateElevationGain([
        { altitude: 100 },
        { altitude: 101 },
        { altitude: 106 },
        { altitude: 102 },
        { altitude: 107 },
      ])
    ).toBe(11);
  });
});

describe('Redux store slices', () => {
  test('keeps speed, avgSpeed, and calories at 0 when stationary', () => {
    const testStore = createTestStore();

    testStore.dispatch(
      startActiveSession({
        workoutId: 'wk_stationary',
        title: 'Morning Run',
        startedAt: 1700000000000,
      })
    );

    const nowMs = 1700000001000;
    testStore.dispatch(
      setCurrentGPSLocation({
        location: {
          latitude: 23.3441,
          longitude: 85.3096,
          accuracy: 8,
          altitude: 0,
          speed: 0,
          bearing: 0,
          timestamp: nowMs,
        },
        smoothedSpeedKmh: 0,
        nowMs,
      })
    );

    for (let i = 1; i <= 10; i++) {
      testStore.dispatch(
        tickActiveSessionElapsed({ weightKg: 70, nowMs: nowMs + i * 1000 })
      );
    }

    const session = testStore.getState().workout.activeSession;
    expect(session?.elapsedSec).toBe(10);
    expect(session?.movingDurationSec).toBe(0);
    expect(session?.currentSpeedKmh).toBe(0);
    expect(session?.averageSpeedKmh).toBe(0);
    expect(session?.maxSpeedKmh).toBe(0);
    expect(session?.calories).toBe(0);
  });

  test('tracks moving speed and resets currentSpeedKmh to 0 after stopping', () => {
    const testStore = createTestStore();
    const baseTime = 1700000000000;

    testStore.dispatch(
      startActiveSession({
        workoutId: 'wk_test_1',
        title: 'Morning Run',
        startedAt: baseTime,
      })
    );

    testStore.dispatch(
      setCurrentGPSLocation({
        location: {
          latitude: 23.3441,
          longitude: 85.3096,
          accuracy: 5,
          altitude: 0,
          speed: 2.777,
          bearing: 0,
          timestamp: baseTime + 1000,
        },
        smoothedSpeedKmh: 10,
        nowMs: baseTime + 1000,
      })
    );

    testStore.dispatch(
      appendRoutePointToSession({
        point: {
          workoutId: 'wk_test_1',
          latitude: 23.3441,
          longitude: 85.3096,
          altitude: 0,
          speed: 10,
          accuracy: 5,
          timestamp: baseTime + 1000,
          sequence: 0,
        },
        segmentDistanceMeters: 1000,
        weightKg: 70,
        nowMs: baseTime + 1000,
      })
    );

    testStore.dispatch(
      tickActiveSessionElapsed({ weightKg: 70, nowMs: baseTime + 2000 })
    );

    let session = testStore.getState().workout.activeSession;
    expect(session?.currentSpeedKmh).toBe(10);
    expect(session?.movingDurationSec).toBe(2);

    // After > 3.5s with no movement, currentSpeedKmh resets to 0 and movingDurationSec stops growing
    testStore.dispatch(
      tickActiveSessionElapsed({ weightKg: 70, nowMs: baseTime + 6000 })
    );

    session = testStore.getState().workout.activeSession;
    expect(session?.currentSpeedKmh).toBe(0);
    expect(session?.movingDurationSec).toBe(2);

    testStore.dispatch(setActiveTrackingPaused(true));
    session = testStore.getState().workout.activeSession;
    expect(session?.isPaused).toBe(true);
    expect(session?.isTracking).toBe(false);

    if (!session) throw new Error('Expected active session');
    const completed = buildCompletedWorkoutFromSession(session, 70);
    expect(completed.id).toBe('wk_test_1');
    expect(completed.status).toBe('completed');
    expect(completed.distanceMeters).toBe(1000);
    expect(completed.routePoints).toHaveLength(1);

    testStore.dispatch(clearActiveSession());
    expect(testStore.getState().workout.activeSession).toBeNull();
  });

  test('updates stats period and offline sync readiness', () => {
    const testStore = createTestStore();
    testStore.dispatch(setSelectedPeriod('This Month'));
    testStore.dispatch(setOfflineReady(true));

    expect(testStore.getState().stats.selectedPeriod).toBe('This Month');
    expect(testStore.getState().sync.isOfflineReady).toBe(true);
  });

  test('opens and closes custom modal state cleanly', () => {
    const testStore = createTestStore();
    testStore.dispatch(
      openModal({
        id: 'modal_1',
        title: 'Delete Activity',
        message: 'Confirm delete?',
        variant: 'danger',
        buttons: [
          { id: 'btn_cancel', label: 'Cancel', variant: 'secondary' },
          { id: 'btn_delete', label: 'Delete', variant: 'danger' },
        ],
      })
    );

    expect(testStore.getState().ui.modal?.title).toBe('Delete Activity');
    expect(testStore.getState().ui.modal?.buttons).toHaveLength(2);

    testStore.dispatch(closeModal());
    expect(testStore.getState().ui.modal).toBeNull();
  });

  test('attaches momentImageUri to completed workout in Redux state', () => {
    const testStore = createTestStore();
    const completedWorkout = {
      id: 'wk_moment_1',
      title: 'Evening Run',
      activityType: 'run' as const,
      startedAt: 1700000000000,
      endedAt: 1700001800000,
      durationSec: 1800,
      distanceMeters: 5000,
      avgSpeedKmh: 10,
      maxSpeedKmh: 12,
      avgPaceSecPerKm: 360,
      calories: 363,
      momentImageUri: null,
      routePoints: [],
      status: 'completed' as const,
      syncStatus: 'pending' as const,
      createdAt: 1700000000000,
      updatedAt: 1700001800000,
    };

    testStore.dispatch(
      saveCompletedWorkout.fulfilled(completedWorkout, 'req1', completedWorkout)
    );
    expect(testStore.getState().workout.workouts[0]?.momentImageUri).toBeNull();

    const updatedWorkout = {
      ...completedWorkout,
      momentImageUri: 'file:///tmp/moment_1.jpg',
    };
    testStore.dispatch(
      saveWorkoutMoment.fulfilled(updatedWorkout, 'req2', {
        workoutId: completedWorkout.id,
        momentImageUri: 'file:///tmp/moment_1.jpg',
      })
    );

    expect(testStore.getState().workout.workouts[0]?.momentImageUri).toBe(
      'file:///tmp/moment_1.jpg'
    );
  });
});
