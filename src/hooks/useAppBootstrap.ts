import { useEffect, useState } from 'react';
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

export const useAppBootstrap = () => {
  const dispatch = useAppDispatch();
  const selectedPeriod = useAppSelector(state => state.stats.selectedPeriod);
  const [isReady, setIsReady] = useState(false);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        await initDatabase();

        await Promise.all([
          dispatch(loadUserProfile()),
          dispatch(fetchWorkouts()),
          dispatch(fetchTodaySummary()),
          dispatch(fetchStatsSummary(selectedPeriod)),
          dispatch(checkRecoverableWorkout()),
          dispatch(refreshSyncStatus()),
        ]);

        dispatch(setOfflineReady(true));
        if (mounted) {
          setIsReady(true);
        }
      } catch (error: any) {
        if (mounted) {
          setBootstrapError(
            error?.message || 'Failed to initialize offline SQLite storage'
          );
          setIsReady(true);
        }
      }
    };

    bootstrap();

    return () => {
      mounted = false;
    };
    // Only run once on app launch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  return {
    isReady,
    bootstrapError,
  };
};
