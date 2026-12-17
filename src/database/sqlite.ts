import { open, DB } from '@op-engineering/op-sqlite';

const DB_NAME = 'pacetrack.db';

let dbInstance: DB | null = null;
let initPromise: Promise<DB> | null = null;

export const getDatabase = (): DB => {
  if (!dbInstance) {
    dbInstance = open({ name: DB_NAME });
  }
  return dbInstance;
};

const createTables = async (db: DB): Promise<void> => {
  await db.execute('PRAGMA journal_mode = WAL;');
  await db.execute('PRAGMA foreign_keys = ON;');

  await db.execute(`
    CREATE TABLE IF NOT EXISTS workouts (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL,
      activity_type TEXT NOT NULL DEFAULT 'run',
      started_at INTEGER NOT NULL,
      ended_at INTEGER,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      distance_meters REAL NOT NULL DEFAULT 0,
      avg_speed_kmh REAL NOT NULL DEFAULT 0,
      max_speed_kmh REAL NOT NULL DEFAULT 0,
      avg_pace_sec_per_km REAL NOT NULL DEFAULT 0,
      calories INTEGER NOT NULL DEFAULT 0,
      moment_image_uri TEXT,
      status TEXT NOT NULL DEFAULT 'completed',
      sync_status TEXT NOT NULL DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS route_points (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workout_id TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      altitude REAL NOT NULL DEFAULT 0,
      speed REAL NOT NULL DEFAULT 0,
      accuracy REAL NOT NULL DEFAULT 0,
      timestamp INTEGER NOT NULL,
      sequence INTEGER NOT NULL,
      FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_workouts_started_at
    ON workouts (started_at DESC);
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_workouts_status
    ON workouts (status);
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_route_points_workout_seq
    ON route_points (workout_id, sequence ASC);
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS user_profile (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      weight_kg REAL NOT NULL DEFAULT 70,
      daily_goal_km REAL NOT NULL DEFAULT 5,
      updated_at INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sync_queue (
      id TEXT PRIMARY KEY NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      action TEXT NOT NULL,
      payload TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      retry_count INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);

  await db.execute(`
    CREATE INDEX IF NOT EXISTS idx_sync_queue_status
    ON sync_queue (status, created_at ASC);
  `);

  // Safe migration for existing offline SQLite databases
  const workoutColumnsRes = await db.execute(`PRAGMA table_info(workouts);`);
  const hasMomentColumn = workoutColumnsRes.rows.some(
    col => String(col.name) === 'moment_image_uri'
  );
  if (!hasMomentColumn) {
    await db.execute(`ALTER TABLE workouts ADD COLUMN moment_image_uri TEXT;`);
  }
};

export const initDatabase = async (): Promise<DB> => {
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    const db = getDatabase();
    await createTables(db);
    return db;
  })();

  try {
    return await initPromise;
  } catch (error) {
    initPromise = null;
    throw error;
  }
};
