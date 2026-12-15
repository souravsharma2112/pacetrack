import { useCallback, useMemo } from 'react';
import { useAppDispatch, useAppSelector } from './redux';
import { fetchStatsSummary, setSelectedPeriod } from '@/store/slices/statsSlice';
import { StatsPeriod } from '@/types/workout';
import {
  formatDistanceKm,
  formatDurationMinutes,
  formatPace,
} from '@/utils/formatters';

export const STATS_PERIODS: StatsPeriod[] = [
  'This Week',
  'This Month',
  'All Time',
];

export const useStats = () => {
  const dispatch = useAppDispatch();
  const selectedPeriod = useAppSelector(state => state.stats.selectedPeriod);
  const summary = useAppSelector(state => state.stats.summary);
  const loading = useAppSelector(state => state.stats.loading);
  const error = useAppSelector(state => state.stats.error);

  const changePeriod = useCallback(
    async (period: StatsPeriod) => {
      dispatch(setSelectedPeriod(period));
      await dispatch(fetchStatsSummary(period));
    },
    [dispatch]
  );

  const cyclePeriod = useCallback(async () => {
    const currentIndex = STATS_PERIODS.indexOf(selectedPeriod);
    const nextPeriod =
      STATS_PERIODS[(currentIndex + 1) % STATS_PERIODS.length];
    await changePeriod(nextPeriod);
  }, [changePeriod, selectedPeriod]);

  const refreshStats = useCallback(async () => {
    await dispatch(fetchStatsSummary(selectedPeriod));
  }, [dispatch, selectedPeriod]);

  const formattedStats = useMemo(
    () => ({
      calories: summary.totalCalories.toLocaleString(),
      duration: formatDurationMinutes(summary.totalDurationSec),
      durationUnit: 'min',
      distance: `${formatDistanceKm(summary.totalDistanceMeters)} km`,
      distanceUnit: 'km',
      avgPace: formatPace(summary.avgPaceSecPerKm),
    }),
    [summary]
  );

  return {
    selectedPeriod,
    summary,
    formattedStats,
    loading,
    error,
    changePeriod,
    cyclePeriod,
    refreshStats,
  };
};
