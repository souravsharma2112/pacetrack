import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from './redux';
import {
  deleteWorkoutById,
  discardWorkoutById,
  fetchTodaySummary,
  fetchWorkouts,
  saveWorkoutMoment,
  selectWorkout,
} from '@/store/slices/workoutSlice';
import { fetchStatsSummary } from '@/store/slices/statsSlice';
import { refreshSyncStatus } from '@/store/slices/syncSlice';

export const useWorkouts = () => {
  const dispatch = useAppDispatch();
  const workouts = useAppSelector(state => state.workout.workouts);
  const selectedWorkoutId = useAppSelector(
    state => state.workout.selectedWorkoutId
  );
  const todaySummary = useAppSelector(state => state.workout.todaySummary);
  const loading = useAppSelector(state => state.workout.loading);
  const error = useAppSelector(state => state.workout.error);
  const selectedPeriod = useAppSelector(state => state.stats.selectedPeriod);

  const selectedWorkout = useMemo(() => {
    if (!selectedWorkoutId) {
      return workouts[0] ?? null;
    }
    return workouts.find(w => w.id === selectedWorkoutId) ?? workouts[0] ?? null;
  }, [workouts, selectedWorkoutId]);

  const refreshWorkouts = useCallback(async () => {
    await Promise.all([
      dispatch(fetchWorkouts()),
      dispatch(fetchTodaySummary()),
    ]);
  }, [dispatch]);

  const setSelectedWorkout = useCallback(
    (workoutId: string | null) => {
      dispatch(selectWorkout(workoutId));
    },
    [dispatch]
  );

  const deleteWorkout = useCallback(
    async (workoutId: string) => {
      await dispatch(deleteWorkoutById(workoutId)).unwrap();
      await Promise.all([
        dispatch(fetchTodaySummary()),
        dispatch(fetchStatsSummary(selectedPeriod)),
        dispatch(refreshSyncStatus()),
      ]);
    },
    [dispatch, selectedPeriod]
  );

  const discardRecoverableWorkout = useCallback(
    async (workoutId: string) => {
      await dispatch(discardWorkoutById(workoutId)).unwrap();
    },
    [dispatch]
  );

  const attachWorkoutMoment = useCallback(
    async (workoutId: string, momentImageUri: string) => {
      const updated = await dispatch(
        saveWorkoutMoment({ workoutId, momentImageUri })
      ).unwrap();
      await dispatch(refreshSyncStatus());
      return updated;
    },
    [dispatch]
  );

  return {
    workouts,
    selectedWorkout,
    selectedWorkoutId,
    todaySummary,
    loading,
    error,
    refreshWorkouts,
    setSelectedWorkout,
    deleteWorkout,
    discardRecoverableWorkout,
    attachWorkoutMoment,
  };
};
