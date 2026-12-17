import { useQuery } from '@tanstack/react-query';
import { initDatabase } from '@/database';
import { useAppDispatch, useAppSelector } from './redux';
import { loadUserProfile } from '@/store/slices/userSlice';
import {
  checkRecoverableWorkout,
  fetchTodaySummary,
  fetchWorkouts,
} from '@/store/slices/workoutSlice';
import { fetchStatsSummary } from '@/store/slices/statsSlice';
import { refreshSyncStatus, setOfflineReady } from '@/store/slices/syncSlice';

export const useAppInitialization = () => {
  const dispatch = useAppDispatch();
  const selectedPeriod = useAppSelector(state => state.stats.selectedPeriod);

  const { isPending, error, refetch } = useQuery<boolean, Error>({
    queryKey: ['app', 'initialization'],
    queryFn: async () => {
      await initDatabase();

      await Promise.all([
        dispatch(loadUserProfile()).unwrap(),
        dispatch(fetchWorkouts()).unwrap(),
        dispatch(fetchTodaySummary()).unwrap(),
        dispatch(fetchStatsSummary(selectedPeriod)).unwrap(),
        dispatch(checkRecoverableWorkout()).unwrap(),
        dispatch(refreshSyncStatus()).unwrap(),
      ]);

      dispatch(setOfflineReady(true));
      return true;
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return {
    isReady: !isPending,
    initializationError: error
      ? error.message || 'Failed to initialize offline SQLite storage'
      : null,
    reinitialize: refetch,
  };
};
