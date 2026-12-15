import { initDatabase } from '@/database/sqlite';
import { enqueueSyncItemInTx } from '@/database/repositories/syncQueueRepository';
import {
  ActivityType,
  RoutePoint,
  StatsPeriod,
  StatsSummary,
  SyncStatus,
  TodayRunSummary,
  Workout,
  WorkoutStatus,
} from '@/types/workout';
import {
  calculatePaceSecPerKm,
  getPeriodStartTimestamp,
  getTodayStartTimestamp,
} from '@/utils/formatters';

type RowRecord = Record<string, unknown>;

const mapWorkoutRow = (
  row: RowRecord,
  routePoints: RoutePoint[] = []
): Workout => ({
  id: String(row.id),
  title: String(row.title),
  activityType: (row.activity_type as ActivityType) ?? 'run',
  startedAt: Number(row.started_at),
  endedAt: row.ended_at != null ? Number(row.ended_at) : null,
  durationSec: Number(row.duration_sec ?? 0),
  distanceMeters: Number(row.distance_meters ?? 0),
  avgSpeedKmh: Number(row.avg_speed_kmh ?? 0),
  maxSpeedKmh: Number(row.max_speed_kmh ?? 0),
  avgPaceSecPerKm: Number(row.avg_pace_sec_per_km ?? 0),
  calories: Number(row.calories ?? 0),
  routePoints,
  status: (row.status as WorkoutStatus) ?? 'completed',
  syncStatus: (row.sync_status as SyncStatus) ?? 'pending',
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
});

const mapRoutePointRow = (row: RowRecord): RoutePoint => ({
  id: row.id != null ? Number(row.id) : undefined,
  workoutId: String(row.workout_id),
  latitude: Number(row.latitude),
  longitude: Number(row.longitude),
  altitude: Number(row.altitude ?? 0),
  speed: Number(row.speed ?? 0),
  accuracy: Number(row.accuracy ?? 0),
  timestamp: Number(row.timestamp),
  sequence: Number(row.sequence ?? 0),
});

const attachRoutePointsToWorkouts = async (
  workoutRows: RowRecord[]
): Promise<Workout[]> => {
  if (workoutRows.length === 0) {
    return [];
  }

  const db = await initDatabase();
  const ids = workoutRows.map(r => String(r.id));
  const placeholders = ids.map(() => '?').join(', ');

  const pointsRes = await db.execute(
    `SELECT * FROM route_points
     WHERE workout_id IN (${placeholders})
     ORDER BY workout_id ASC, sequence ASC`,
    ids
  );

  const groupedPoints = new Map<string, RoutePoint[]>();
  for (const pointRow of pointsRes.rows) {
    const point = mapRoutePointRow(pointRow);
    const list = groupedPoints.get(point.workoutId);
    if (list) {
      list.push(point);
    } else {
      groupedPoints.set(point.workoutId, [point]);
    }
  }

  return workoutRows.map(row =>
    mapWorkoutRow(row, groupedPoints.get(String(row.id)) ?? [])
  );
};

export const workoutRepository = {
  async createInProgressWorkout(workout: Workout): Promise<void> {
    const db = await initDatabase();
    await db.transaction(async tx => {
      await tx.execute(
        `INSERT INTO workouts (
          id, title, activity_type, started_at, ended_at, duration_sec,
          distance_meters, avg_speed_kmh, max_speed_kmh, avg_pace_sec_per_km,
          calories, status, sync_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          workout.id,
          workout.title,
          workout.activityType,
          workout.startedAt,
          workout.endedAt,
          workout.durationSec,
          workout.distanceMeters,
          workout.avgSpeedKmh,
          workout.maxSpeedKmh,
          workout.avgPaceSecPerKm,
          workout.calories,
          'in_progress',
          'pending',
          workout.createdAt,
          workout.updatedAt,
        ]
      );
    });
  },

  async appendRoutePointAndUpdateProgress(params: {
    workoutId: string;
    point: RoutePoint;
    durationSec: number;
    distanceMeters: number;
    avgSpeedKmh: number;
    maxSpeedKmh: number;
    avgPaceSecPerKm: number;
    calories: number;
  }): Promise<void> {
    const db = await initDatabase();
    const now = Date.now();
    await db.transaction(async tx => {
      await tx.execute(
        `INSERT INTO route_points (
          workout_id, latitude, longitude, altitude, speed, accuracy, timestamp, sequence
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          params.workoutId,
          params.point.latitude,
          params.point.longitude,
          params.point.altitude,
          params.point.speed,
          params.point.accuracy,
          params.point.timestamp,
          params.point.sequence,
        ]
      );

      await tx.execute(
        `UPDATE workouts
         SET duration_sec = ?, distance_meters = ?, avg_speed_kmh = ?,
             max_speed_kmh = ?, avg_pace_sec_per_km = ?, calories = ?, updated_at = ?
         WHERE id = ?`,
        [
          params.durationSec,
          params.distanceMeters,
          params.avgSpeedKmh,
          params.maxSpeedKmh,
          params.avgPaceSecPerKm,
          params.calories,
          now,
          params.workoutId,
        ]
      );
    });
  },

  async completeWorkout(workout: Workout): Promise<Workout> {
    const db = await initDatabase();
    const now = Date.now();
    const completedWorkout: Workout = {
      ...workout,
      endedAt: workout.endedAt ?? now,
      status: 'completed',
      syncStatus: 'pending',
      updatedAt: now,
    };

    await db.transaction(async tx => {
      await tx.execute(
        `INSERT OR REPLACE INTO workouts (
          id, title, activity_type, started_at, ended_at, duration_sec,
          distance_meters, avg_speed_kmh, max_speed_kmh, avg_pace_sec_per_km,
          calories, status, sync_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          completedWorkout.id,
          completedWorkout.title,
          completedWorkout.activityType,
          completedWorkout.startedAt,
          completedWorkout.endedAt,
          completedWorkout.durationSec,
          completedWorkout.distanceMeters,
          completedWorkout.avgSpeedKmh,
          completedWorkout.maxSpeedKmh,
          completedWorkout.avgPaceSecPerKm,
          completedWorkout.calories,
          'completed',
          'pending',
          completedWorkout.createdAt,
          completedWorkout.updatedAt,
        ]
      );

      // Ensure route_points table accurately matches final route points
      await tx.execute(`DELETE FROM route_points WHERE workout_id = ?`, [
        completedWorkout.id,
      ]);

      for (let i = 0; i < completedWorkout.routePoints.length; i++) {
        const pt = completedWorkout.routePoints[i];
        await tx.execute(
          `INSERT INTO route_points (
            workout_id, latitude, longitude, altitude, speed, accuracy, timestamp, sequence
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            completedWorkout.id,
            pt.latitude,
            pt.longitude,
            pt.altitude,
            pt.speed,
            pt.accuracy,
            pt.timestamp,
            i,
          ]
        );
      }

      await enqueueSyncItemInTx(tx, {
        entityType: 'workout',
        entityId: completedWorkout.id,
        action: 'upsert',
        payload: completedWorkout,
      });
    });

    return completedWorkout;
  },

  async getAllCompletedWorkouts(limit = 50): Promise<Workout[]> {
    const db = await initDatabase();
    const res = await db.execute(
      `SELECT * FROM workouts
       WHERE status = 'completed'
       ORDER BY started_at DESC
       LIMIT ?`,
      [limit]
    );
    return attachRoutePointsToWorkouts(res.rows);
  },

  async getWorkoutById(id: string): Promise<Workout | null> {
    const db = await initDatabase();
    const res = await db.execute(
      `SELECT * FROM workouts WHERE id = ? LIMIT 1`,
      [id]
    );
    if (res.rows.length === 0) {
      return null;
    }
    const workouts = await attachRoutePointsToWorkouts(res.rows);
    return workouts[0] ?? null;
  },

  async getLatestInProgressWorkout(): Promise<Workout | null> {
    const db = await initDatabase();
    const res = await db.execute(
      `SELECT * FROM workouts
       WHERE status IN ('in_progress', 'paused')
       ORDER BY updated_at DESC
       LIMIT 1`
    );
    if (res.rows.length === 0) {
      return null;
    }
    const workouts = await attachRoutePointsToWorkouts(res.rows);
    return workouts[0] ?? null;
  },

  async discardWorkout(id: string): Promise<void> {
    const db = await initDatabase();
    await db.transaction(async tx => {
      await tx.execute(`DELETE FROM route_points WHERE workout_id = ?`, [id]);
      await tx.execute(`DELETE FROM workouts WHERE id = ?`, [id]);
    });
  },

  async deleteWorkout(id: string): Promise<void> {
    const db = await initDatabase();
    await db.transaction(async tx => {
      await tx.execute(`DELETE FROM route_points WHERE workout_id = ?`, [id]);
      await tx.execute(`DELETE FROM workouts WHERE id = ?`, [id]);
      await enqueueSyncItemInTx(tx, {
        entityType: 'workout',
        entityId: id,
        action: 'delete',
        payload: { id },
      });
    });
  },

  async getStatsByPeriod(period: StatsPeriod): Promise<StatsSummary> {
    const db = await initDatabase();
    const startTs = getPeriodStartTimestamp(period);

    const query =
      startTs !== null
        ? `SELECT
             COALESCE(SUM(calories), 0) as total_calories,
             COALESCE(SUM(duration_sec), 0) as total_duration_sec,
             COALESCE(SUM(distance_meters), 0) as total_distance_meters,
             COUNT(*) as workout_count
           FROM workouts
           WHERE status = 'completed' AND started_at >= ?`
        : `SELECT
             COALESCE(SUM(calories), 0) as total_calories,
             COALESCE(SUM(duration_sec), 0) as total_duration_sec,
             COALESCE(SUM(distance_meters), 0) as total_distance_meters,
             COUNT(*) as workout_count
           FROM workouts
           WHERE status = 'completed'`;

    const res =
      startTs !== null
        ? await db.execute(query, [startTs])
        : await db.execute(query);

    const row = res.rows[0] ?? {};
    const totalCalories = Number(row.total_calories ?? 0);
    const totalDurationSec = Number(row.total_duration_sec ?? 0);
    const totalDistanceMeters = Number(row.total_distance_meters ?? 0);
    const workoutCount = Number(row.workout_count ?? 0);

    return {
      period,
      totalCalories,
      totalDurationSec,
      totalDistanceMeters,
      avgPaceSecPerKm: calculatePaceSecPerKm(
        totalDistanceMeters,
        totalDurationSec
      ),
      workoutCount,
    };
  },

  async getTodaySummary(): Promise<TodayRunSummary> {
    const db = await initDatabase();
    const todayStart = getTodayStartTimestamp();

    const res = await db.execute(
      `SELECT
         COALESCE(SUM(distance_meters), 0) as distance_meters,
         COALESCE(SUM(duration_sec), 0) as duration_sec,
         COUNT(*) as workout_count
       FROM workouts
       WHERE status = 'completed' AND started_at >= ?`,
      [todayStart]
    );

    const row = res.rows[0] ?? {};
    const distanceMeters = Number(row.distance_meters ?? 0);
    const durationSec = Number(row.duration_sec ?? 0);
    const workoutCount = Number(row.workout_count ?? 0);
    const avgSpeedKmh =
      durationSec > 0 ? distanceMeters / 1000 / (durationSec / 3600) : 0;

    return {
      distanceMeters,
      durationSec,
      avgSpeedKmh,
      workoutCount,
    };
  },
};
