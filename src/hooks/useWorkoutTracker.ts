import { useCallback } from 'react';
import { gpsTrackerService } from '@/services/gpsTrackerService';
import { ActivityType, Workout } from '@/types/workout';
import { useAppSelector } from './redux';

export const useWorkoutTracker = () => {
  const activeSession = useAppSelector(state => state.workout.activeSession);
  const recoverableWorkout = useAppSelector(
    state => state.workout.recoverableWorkout
  );
  const saving = useAppSelector(state => state.workout.saving);
  const globalError = useAppSelector(state => state.workout.error);

  const startWorkout = useCallback(async (activityType: ActivityType = 'run') => {
    return gpsTrackerService.startNewWorkout(activityType);
  }, []);

  const pauseWorkout = useCallback(async () => {
    await gpsTrackerService.pauseWorkout();
  }, []);

  const resumeWorkout = useCallback(async () => {
    await gpsTrackerService.resumeWorkout();
  }, []);

  const stopAndSaveWorkout = useCallback(async (): Promise<Workout | null> => {
    return gpsTrackerService.stopAndSaveWorkout();
  }, []);

  const discardWorkout = useCallback(async () => {
    await gpsTrackerService.discardActiveWorkout();
  }, []);

  const resumeRecoverableWorkout = useCallback(
    async (workout: Workout) => {
      return gpsTrackerService.resumeFromRecoveredWorkout(workout);
    },
    []
  );

  return {
    activeSession,
    recoverableWorkout,
    isTracking: activeSession?.isTracking ?? false,
    isPaused: activeSession?.isPaused ?? false,
    hasActiveSession: activeSession !== null,
    saving,
    error: activeSession?.error ?? globalError,
    routeCoordinates: activeSession?.routePoints ?? [],
    distanceMeters: activeSession?.distanceMeters ?? 0,
    distanceKm: (activeSession?.distanceMeters ?? 0) / 1000,
    elapsedSec: activeSession?.elapsedSec ?? 0,
    speed: activeSession?.currentSpeedKmh ?? 0,
    averageSpeed: activeSession?.averageSpeedKmh ?? 0,
    maxSpeed: activeSession?.maxSpeedKmh ?? 0,
    calories: activeSession?.calories ?? 0,
    currentLocation: activeSession?.currentLocation ?? null,
    startWorkout,
    pauseWorkout,
    resumeWorkout,
    stopAndSaveWorkout,
    discardWorkout,
    resumeRecoverableWorkout,
  };
};
