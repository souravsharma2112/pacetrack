import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from './redux';
import { updateUserProfile } from '@/store/slices/userSlice';
import { UserProfile } from '@/types/workout';
import { refreshSyncStatus } from '@/store/slices/syncSlice';

export const useUserProfile = () => {
  const dispatch = useAppDispatch();
  const profile = useAppSelector(state => state.user.profile);
  const loading = useAppSelector(state => state.user.loading);
  const pendingSyncCount = useAppSelector(state => state.sync.pendingCount);
  const isOfflineReady = useAppSelector(state => state.sync.isOfflineReady);

  const updateProfile = useCallback(
    async (
      updates: Partial<Pick<UserProfile, 'name' | 'subtitle' | 'weightKg' | 'dailyGoalKm'>>
    ) => {
      const updated = await dispatch(updateUserProfile(updates)).unwrap();
      await dispatch(refreshSyncStatus());
      return updated;
    },
    [dispatch]
  );

  return {
    profile,
    name: profile?.name ?? 'Runner',
    subtitle: profile?.subtitle ?? 'Stay Active, Stay Healthy!',
    weightKg: profile?.weightKg ?? 70,
    dailyGoalKm: profile?.dailyGoalKm ?? 5,
    loading,
    pendingSyncCount,
    isOfflineReady,
    updateProfile,
  };
};
