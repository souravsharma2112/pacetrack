export interface Coordinate {
  latitude: number;
  longitude: number;
}

export interface GPSLocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number;
  speed: number;
  bearing: number;
  timestamp: number;
}

export interface RoutePoint extends Coordinate {
  id?: number;
  workoutId: string;
  altitude: number;
  speed: number;
  accuracy: number;
  timestamp: number;
  sequence: number;
}

export type ActivityType = 'run' | 'walk' | 'cycle';

export type WorkoutStatus = 'in_progress' | 'paused' | 'completed';

export type SyncStatus = 'pending' | 'synced' | 'failed';

export interface Workout {
  id: string;
  title: string;
  activityType: ActivityType;
  startedAt: number;
  endedAt: number | null;
  durationSec: number;
  distanceMeters: number;
  avgSpeedKmh: number;
  maxSpeedKmh: number;
  avgPaceSecPerKm: number;
  calories: number;
  momentImageUri?: string | null;
  routePoints: RoutePoint[];
  status: WorkoutStatus;
  syncStatus: SyncStatus;
  createdAt: number;
  updatedAt: number;
}

export type StatsPeriod = 'This Week' | 'This Month' | 'All Time';

export interface StatsSummary {
  period: StatsPeriod;
  totalCalories: number;
  totalDurationSec: number;
  totalDistanceMeters: number;
  avgPaceSecPerKm: number;
  workoutCount: number;
}

export interface TodayRunSummary {
  distanceMeters: number;
  durationSec: number;
  avgSpeedKmh: number;
  workoutCount: number;
}

export interface UserProfile {
  id: string;
  name: string;
  subtitle: string;
  weightKg: number;
  dailyGoalKm: number;
  updatedAt: number;
}

export type SyncEntityType = 'workout' | 'profile';
export type SyncActionType = 'upsert' | 'delete';

export interface SyncQueueItem {
  id: string;
  entityType: SyncEntityType;
  entityId: string;
  action: SyncActionType;
  payload: string;
  status: SyncStatus;
  retryCount: number;
  lastError: string | null;
  createdAt: number;
  updatedAt: number;
}
