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

/**
 * Maps a raw SQLite row from `workouts` and its ordered `routePoints` into a `Workout`.
 */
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
  momentImageUri:
    row.moment_image_uri != null ? String(row.moment_image_uri) : null,
  routePoints,
  status: (row.status as WorkoutStatus) ?? 'completed',
  syncStatus: (row.sync_status as SyncStatus) ?? 'pending',
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
});

/**
 * Maps a raw SQLite row from `route_points` into a typed `RoutePoint`.
 */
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

/**
 * Hydrates `route_points` for a list of workout rows in a single `IN (...)` query
 * to avoid N+1 SQLite round-trips.
 */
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

  // Group points by workout_id in memory while preserving ascending sequence order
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

/**
 * Repository for offline-first workout persistence, incremental GPS logging,
 * crash recovery, moment attachment, and SQLite-level stats aggregations.
 */
export const workoutRepository = {
  /**
   * Inserts a draft `in_progress` workout row when tracking starts so interrupted
   * runs can be recovered if the app is killed mid-session.
   */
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

  /**
   * Incrementally appends a validated GPS point and updates live workout totals
   * inside one transaction during an active run.
   */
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

  /**
   * Finalizes a workout as `completed`, rewrites its canonical ordered `route_points`,
   * and enqueues an outbox `upsert` item in `sync_queue`.
   */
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
          calories, moment_image_uri, status, sync_status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
          completedWorkout.momentImageUri ?? null,
          'completed',
          'pending',
          completedWorkout.createdAt,
          completedWorkout.updatedAt,
        ]
      );

      // Replace route points so sequence indices match the finalized workout array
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

  /**
   * Fetches completed workouts ordered newest first, hydrated with their route points.
   */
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

  /**
   * Fetches a single workout and its route points by ID, or `null` if not found.
   */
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

  /**
   * Finds the most recent unfinished (`in_progress` or `paused`) workout for crash recovery.
   */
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

  /**
   * Saves a captured moment image URI on a workout and queues a sync update.
   */
  async attachMomentToWorkout(
    workoutId: string,
    momentImageUri: string
  ): Promise<Workout | null> {
    const db = await initDatabase();
    const now = Date.now();

    await db.transaction(async tx => {
      await tx.execute(
        `UPDATE workouts
         SET moment_image_uri = ?, sync_status = 'pending', updated_at = ?
         WHERE id = ?`,
        [momentImageUri, now, workoutId]
      );

      await enqueueSyncItemInTx(tx, {
        entityType: 'workout',
        entityId: workoutId,
        action: 'upsert',
        payload: { id: workoutId, momentImageUri, updatedAt: now },
      });
    });

    return this.getWorkoutById(workoutId);
  },

  /**
   * Permanently removes an uncompleted/discarded workout without queueing a remote delete.
   */
  async discardWorkout(id: string): Promise<void> {
    const db = await initDatabase();
    await db.transaction(async tx => {
      await tx.execute(`DELETE FROM route_points WHERE workout_id = ?`, [id]);
      await tx.execute(`DELETE FROM workouts WHERE id = ?`, [id]);
    });
  },

  /**
   * Deletes a completed workout and its route points, and enqueues a `delete` sync event.
   */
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

  /**
   * Aggregates completed workout metrics (`calories`, `duration`, `distance`, `count`)
   * directly in SQLite for the requested time period.
   */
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

  /**
   * Aggregates today's completed workouts for the Home screen summary card.
   */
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
