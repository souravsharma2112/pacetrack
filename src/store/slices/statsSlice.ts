import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { workoutRepository } from '@/database';
import { StatsPeriod, StatsSummary } from '@/types/workout';

interface StatsState {
  selectedPeriod: StatsPeriod;
  summary: StatsSummary;
  loading: boolean;
  error: string | null;
}

const initialState: StatsState = {
  selectedPeriod: 'This Week',
  summary: {
    period: 'This Week',
    totalCalories: 0,
    totalDurationSec: 0,
    totalDistanceMeters: 0,
    avgPaceSecPerKm: 0,
    workoutCount: 0,
  },
  loading: false,
  error: null,
};

export const fetchStatsSummary = createAsyncThunk<StatsSummary, StatsPeriod>(
  'stats/fetchSummary',
  async period => {
    return workoutRepository.getStatsByPeriod(period);
  }
);

const statsSlice = createSlice({
  name: 'stats',
  initialState,
  reducers: {
    setSelectedPeriod(state, action: PayloadAction<StatsPeriod>) {
      state.selectedPeriod = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(fetchStatsSummary.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStatsSummary.fulfilled, (state, action) => {
        state.loading = false;
        state.summary = action.payload;
        state.selectedPeriod = action.payload.period;
      })
      .addCase(fetchStatsSummary.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load stats';
      });
  },
});

export const { setSelectedPeriod } = statsSlice.actions;
export default statsSlice.reducer;
