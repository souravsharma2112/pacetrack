import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { userRepository } from '@/database';
import { UserProfile } from '@/types/workout';

interface UserState {
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserState = {
  profile: null,
  loading: false,
  error: null,
};

export const loadUserProfile = createAsyncThunk<UserProfile>(
  'user/loadProfile',
  async () => {
    return userRepository.getOrCreateProfile();
  }
);

export const updateUserProfile = createAsyncThunk<
  UserProfile,
  Partial<Pick<UserProfile, 'name' | 'subtitle' | 'weightKg' | 'dailyGoalKm'>>
>('user/updateProfile', async updates => {
  return userRepository.updateProfile(updates);
});

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(loadUserProfile.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.profile = action.payload;
      })
      .addCase(loadUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message ?? 'Failed to load profile';
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.profile = action.payload;
      });
  },
});

export default userSlice.reducer;
