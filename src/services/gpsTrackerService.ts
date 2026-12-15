import {
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { workoutRepository } from '@/database';
import { store } from '@/store';
import { fetchStatsSummary } from '@/store/slices/statsSlice';
import { refreshSyncStatus } from '@/store/slices/syncSlice';
import {
  appendRoutePointToSession,
  buildCompletedWorkoutFromSession,
  clearActiveSession,
  discardWorkoutById,
  fetchTodaySummary,
  fetchWorkouts,
  resetStationarySpeed,
  saveCompletedWorkout,
  setActiveTrackingError,
  setActiveTrackingPaused,
  setCurrentGPSLocation,
  startActiveSession,
  tickActiveSessionElapsed,
} from '@/store/slices/workoutSlice';
import { ActivityType, GPSLocationData, RoutePoint, Workout } from '@/types/workout';
import { calculateDistance } from '@/utils/calculateDistance';
import {
  calculatePaceSecPerKm,
  generateId,
  getDefaultWorkoutTitle,
} from '@/utils/formatters';

const { GPSLocation } = NativeModules;
const MAX_ACCURACY_METERS = 30;
const INITIAL_FIX_MAX_AGE_MS = 30000;
const MIN_ACTIVE_SPEED_MPS = 0.55; // ~2.0 km/h
const MOVING_STEP_METERS = 3.5;
const MOVING_WINDOW_MS = 8000;
const MAX_REALISTIC_SPEED_MPS = 15; // 54 km/h

class GPSTrackerService {
  private emitter = GPSLocation ? new NativeEventEmitter(GPSLocation) : null;
  private subscription: { remove: () => void } | null = null;
  private timerId: ReturnType<typeof setInterval> | null = null;
  private previousLocation: GPSLocationData | null = null;

  private async requestLocationPermission(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      store.dispatch(
        setActiveTrackingError('GPS tracking is currently supported only on Android')
      );
      return false;
    }

    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
    );

    return result === PermissionsAndroid.RESULTS.GRANTED;
  }

  private startElapsedTimer() {
    this.stopElapsedTimer();
    this.timerId = setInterval(() => {
      const state = store.getState();
      const weightKg = state.user.profile?.weightKg ?? 70;
      store.dispatch(tickActiveSessionElapsed({ weightKg }));
    }, 1000);
  }

  private stopElapsedTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private attachListener() {
    this.subscription?.remove();
    this.subscription = null;

    if (!this.emitter) {
      return;
    }

    this.subscription = this.emitter.addListener(
      'GPSLocationUpdate',
      (...args: readonly Object[]) => {
        const data = args[0] as GPSLocationData;
        this.handleLocationUpdate(data);
      }
    );
  }

  private handleLocationUpdate(data: GPSLocationData) {
    const state = store.getState();
    const session = state.workout.activeSession;
    if (!session || !session.isTracking || session.isPaused) {
      return;
    }

    if (
      !Number.isFinite(data.latitude) ||
      !Number.isFinite(data.longitude) ||
      !Number.isFinite(data.accuracy) ||
      data.latitude < -90 ||
      data.latitude > 90 ||
      data.longitude < -180 ||
      data.longitude > 180
    ) {
      return;
    }

    const nowMs = Date.now();
    const fixTimestamp =
      Number.isFinite(data.timestamp) && data.timestamp > 0
        ? data.timestamp
        : nowMs;
    const normalizedFix: GPSLocationData = {
      ...data,
      timestamp: fixTimestamp,
    };
    const previous = this.previousLocation;
    const sequence = session.routePoints.length;
    const weightKg = state.user.profile?.weightKg ?? 70;
    const rawSpeedMps = Number.isFinite(data.speed) ? Math.max(0, data.speed) : 0;

    // Ignore very stale cached fixes on initial lock only
    if (!previous && nowMs - fixTimestamp > INITIAL_FIX_MAX_AGE_MS) {
      return;
    }

    if (data.accuracy > MAX_ACCURACY_METERS) {
      return;
    }

    if (!previous) {
      this.previousLocation = normalizedFix;
      const firstPoint: RoutePoint = {
        workoutId: session.workoutId,
        latitude: data.latitude,
        longitude: data.longitude,
        altitude: data.altitude ?? 0,
        speed: 0,
        accuracy: data.accuracy,
        timestamp: fixTimestamp,
        sequence,
      };

      store.dispatch(
        setCurrentGPSLocation({
          location: normalizedFix,
          smoothedSpeedKmh: 0,
          nowMs,
        })
      );

      store.dispatch(
        appendRoutePointToSession({
          point: firstPoint,
          segmentDistanceMeters: 0,
          weightKg,
          nowMs,
        })
      );

      this.persistRoutePointSafe(firstPoint, 0);
      return;
    }

    const segmentDistance = calculateDistance(
      previous.latitude,
      previous.longitude,
      data.latitude,
      data.longitude
    );

    const timeDifferenceSec = (fixTimestamp - previous.timestamp) / 1000;
    if (timeDifferenceSec <= 0) {
      return;
    }

    const segmentSpeedMps = segmentDistance / timeDifferenceSec;

    // Ignore unrealistic GPS teleport spikes (> 54 km/h)
    if (segmentSpeedMps > MAX_REALISTIC_SPEED_MPS) {
      return;
    }

    const combinedAccuracy = Math.max(data.accuracy, previous.accuracy, 5);
    const wasRecentlyMoving =
      session.lastMovementAt !== null &&
      nowMs - session.lastMovementAt <= MOVING_WINDOW_MS;

    // If still at initial point and GPS refines its lock without real motion, upgrade anchor silently
    if (
      session.distanceMeters === 0 &&
      rawSpeedMps < MIN_ACTIVE_SPEED_MPS &&
      data.accuracy < previous.accuracy * 0.7 &&
      segmentDistance < combinedAccuracy
    ) {
      this.previousLocation = normalizedFix;
      store.dispatch(resetStationarySpeed());
      return;
    }

    // Two-tier stationary vs real-time motion gate:
    // - While moving or with valid Doppler speed: draw crisp polyline vertices every ~3.5m
    // - From stationary with no Doppler speed: require larger displacement to block desk GPS jitter
    const requiredDistance = wasRecentlyMoving
      ? MOVING_STEP_METERS
      : rawSpeedMps >= MIN_ACTIVE_SPEED_MPS
      ? MOVING_STEP_METERS
      : Math.max(8, Math.min(combinedAccuracy * 0.65, 14));

    const hasConfirmedMotion =
      segmentDistance >= requiredDistance &&
      segmentSpeedMps >= 0.45 &&
      (wasRecentlyMoving ||
        rawSpeedMps >= MIN_ACTIVE_SPEED_MPS ||
        segmentSpeedMps >= 0.55);

    if (!hasConfirmedMotion) {
      // Keep previousLocation anchored so stationary GPS jitter never accumulates
      if (rawSpeedMps < MIN_ACTIVE_SPEED_MPS) {
        store.dispatch(resetStationarySpeed());
      }
      return;
    }

    this.previousLocation = normalizedFix;

    const effectiveSpeedMps = Math.min(
      MAX_REALISTIC_SPEED_MPS,
      rawSpeedMps >= MIN_ACTIVE_SPEED_MPS ? rawSpeedMps : segmentSpeedMps
    );
    const rawSpeedKmh = effectiveSpeedMps * 3.6;
    const prevSpeedKmh = session.currentSpeedKmh;
    const smoothedSpeedKmh =
      prevSpeedKmh > 0 ? prevSpeedKmh * 0.4 + rawSpeedKmh * 0.6 : rawSpeedKmh;

    store.dispatch(
      setCurrentGPSLocation({
        location: normalizedFix,
        smoothedSpeedKmh,
        nowMs,
      })
    );

    const point: RoutePoint = {
      workoutId: session.workoutId,
      latitude: data.latitude,
      longitude: data.longitude,
      altitude: data.altitude ?? 0,
      speed: smoothedSpeedKmh,
      accuracy: data.accuracy,
      timestamp: fixTimestamp,
      sequence,
    };

    store.dispatch(
      appendRoutePointToSession({
        point,
        segmentDistanceMeters: segmentDistance,
        weightKg,
        nowMs,
      })
    );

    this.persistRoutePointSafe(point, segmentDistance);
  }

  private persistRoutePointSafe(
    point: RoutePoint,
    _segmentDistanceMeters: number
  ) {
    const updatedSession = store.getState().workout.activeSession;
    if (!updatedSession) return;

    const effectiveSec =
      updatedSession.movingDurationSec > 0
        ? updatedSession.movingDurationSec
        : updatedSession.elapsedSec;

    workoutRepository
      .appendRoutePointAndUpdateProgress({
        workoutId: updatedSession.workoutId,
        point,
        durationSec: updatedSession.elapsedSec,
        distanceMeters: updatedSession.distanceMeters,
        avgSpeedKmh: updatedSession.averageSpeedKmh,
        maxSpeedKmh: updatedSession.maxSpeedKmh,
        avgPaceSecPerKm:
          updatedSession.distanceMeters >= 10
            ? calculatePaceSecPerKm(updatedSession.distanceMeters, effectiveSec)
            : 0,
        calories: updatedSession.calories,
      })
      .catch(err => {
        console.warn('Failed to persist route point to SQLite:', err);
      });
  }

  async startNewWorkout(activityType: ActivityType = 'run'): Promise<boolean> {
    const existing = store.getState().workout.activeSession;
    if (existing?.isTracking) {
      return true;
    }

    store.dispatch(setActiveTrackingError(null));

    if (!GPSLocation || !this.emitter) {
      store.dispatch(
        setActiveTrackingError('GPS native module is not available')
      );
      return false;
    }

    const granted = await this.requestLocationPermission();
    if (!granted) {
      store.dispatch(setActiveTrackingError('Location permission denied'));
      return false;
    }

    const now = Date.now();
    const workoutId = generateId('wk');
    const title = getDefaultWorkoutTitle(now);

    this.previousLocation = null;

    const draftWorkout: Workout = {
      id: workoutId,
      title,
      activityType,
      startedAt: now,
      endedAt: null,
      durationSec: 0,
      distanceMeters: 0,
      avgSpeedKmh: 0,
      maxSpeedKmh: 0,
      avgPaceSecPerKm: 0,
      calories: 0,
      routePoints: [],
      status: 'in_progress',
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };

    try {
      await workoutRepository.createInProgressWorkout(draftWorkout);

      store.dispatch(
        startActiveSession({
          workoutId,
          title,
          activityType,
          startedAt: now,
        })
      );

      this.attachListener();
      await GPSLocation.startTracking();
      this.startElapsedTimer();
      return true;
    } catch (e: any) {
      this.subscription?.remove();
      this.subscription = null;
      this.stopElapsedTimer();
      store.dispatch(clearActiveSession());
      await workoutRepository.discardWorkout(workoutId).catch(() => {});
      store.dispatch(
        setActiveTrackingError(e?.message || 'GPS tracking failed')
      );
      return false;
    }
  }

  async resumeFromRecoveredWorkout(workout: Workout): Promise<boolean> {
    if (!GPSLocation || !this.emitter) {
      store.dispatch(
        setActiveTrackingError('GPS native module is not available')
      );
      return false;
    }

    const granted = await this.requestLocationPermission();
    if (!granted) {
      store.dispatch(setActiveTrackingError('Location permission denied'));
      return false;
    }

    const lastPt = workout.routePoints[workout.routePoints.length - 1];
    this.previousLocation = lastPt
      ? {
          latitude: lastPt.latitude,
          longitude: lastPt.longitude,
          accuracy: lastPt.accuracy,
          altitude: lastPt.altitude,
          speed: lastPt.speed / 3.6,
          bearing: 0,
          timestamp: lastPt.timestamp,
        }
      : null;

    store.dispatch(
      startActiveSession({
        workoutId: workout.id,
        title: workout.title,
        activityType: workout.activityType,
        startedAt: workout.startedAt,
        routePoints: workout.routePoints,
        distanceMeters: workout.distanceMeters,
        elapsedSec: workout.durationSec,
        maxSpeedKmh: workout.maxSpeedKmh,
      })
    );

    try {
      this.attachListener();
      await GPSLocation.startTracking();
      this.startElapsedTimer();
      return true;
    } catch (e: any) {
      store.dispatch(setActiveTrackingPaused(true));
      store.dispatch(
        setActiveTrackingError(e?.message || 'Unable to resume GPS tracking')
      );
      return false;
    }
  }

  async pauseWorkout(): Promise<void> {
    try {
      if (GPSLocation) {
        await GPSLocation.stopTracking();
      }
      this.subscription?.remove();
      this.subscription = null;
      this.stopElapsedTimer();
      store.dispatch(setActiveTrackingPaused(true));
    } catch (e: any) {
      store.dispatch(
        setActiveTrackingError(e?.message || 'Unable to pause GPS tracking')
      );
    }
  }

  async resumeWorkout(): Promise<void> {
    const session = store.getState().workout.activeSession;
    if (!session) return;

    try {
      if (!GPSLocation || !this.emitter) {
        throw new Error('GPS native module is not available');
      }

      const granted = await this.requestLocationPermission();
      if (!granted) {
        store.dispatch(setActiveTrackingError('Location permission denied'));
        return;
      }

      store.dispatch(setActiveTrackingError(null));
      store.dispatch(setActiveTrackingPaused(false));
      this.attachListener();
      await GPSLocation.startTracking();
      this.startElapsedTimer();
    } catch (e: any) {
      store.dispatch(setActiveTrackingPaused(true));
      store.dispatch(
        setActiveTrackingError(e?.message || 'Unable to resume GPS tracking')
      );
    }
  }

  async stopAndSaveWorkout(): Promise<Workout | null> {
    const state = store.getState();
    const session = state.workout.activeSession;

    try {
      if (GPSLocation) {
        await GPSLocation.stopTracking().catch(() => {});
      }
    } finally {
      this.subscription?.remove();
      this.subscription = null;
      this.stopElapsedTimer();
      this.previousLocation = null;
    }

    if (!session) {
      return null;
    }

    // Discard empty instant-stop sessions (< 2 seconds & < 5m & <= 1 GPS point)
    if (
      session.elapsedSec < 2 &&
      session.distanceMeters < 5 &&
      session.routePoints.length <= 1
    ) {
      await store.dispatch(discardWorkoutById(session.workoutId));
      return null;
    }

    const weightKg = state.user.profile?.weightKg ?? 70;
    const completedWorkout = buildCompletedWorkoutFromSession(
      session,
      weightKg
    );

    const saved = await store
      .dispatch(saveCompletedWorkout(completedWorkout))
      .unwrap();

    const selectedPeriod = store.getState().stats.selectedPeriod;
    await Promise.all([
      store.dispatch(fetchWorkouts()),
      store.dispatch(fetchTodaySummary()),
      store.dispatch(fetchStatsSummary(selectedPeriod)),
      store.dispatch(refreshSyncStatus()),
    ]);

    return saved;
  }

  async discardActiveWorkout(): Promise<void> {
    const session = store.getState().workout.activeSession;

    try {
      if (GPSLocation) {
        await GPSLocation.stopTracking().catch(() => {});
      }
    } finally {
      this.subscription?.remove();
      this.subscription = null;
      this.stopElapsedTimer();
      this.previousLocation = null;
    }

    if (session) {
      await store.dispatch(discardWorkoutById(session.workoutId));
    } else {
      store.dispatch(clearActiveSession());
    }
  }
}

export const gpsTrackerService = new GPSTrackerService();
