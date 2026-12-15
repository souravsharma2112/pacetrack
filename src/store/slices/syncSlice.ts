import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { syncQueueRepository } from '@/database';

interface SyncState {
  pendingCount: number;
  isOfflineReady: boolean;
  lastSyncedAt: number | null;
  error: string | null;
}

const initialState: SyncState = {
  pendingCount: 0,
  isOfflineReady: false,
  lastSyncedAt: null,
  error: null,
};

export const refreshSyncStatus = createAsyncThunk<number>(
  'sync/refreshStatus',
  async () => {
    return syncQueueRepository.getPendingCount();
  }
);

const syncSlice = createSlice({
  name: 'sync',
  initialState,
  reducers: {
    setOfflineReady(state, action: PayloadAction<boolean>) {
      state.isOfflineReady = action.payload;
    },
  },
  extraReducers: builder => {
    builder
      .addCase(refreshSyncStatus.fulfilled, (state, action) => {
        state.pendingCount = action.payload;
        state.error = null;
      })
      .addCase(refreshSyncStatus.rejected, (state, action) => {
        state.error = action.error.message ?? 'Failed to read sync queue';
      });
  },
});

export const { setOfflineReady } = syncSlice.actions;
export default syncSlice.reducer;
