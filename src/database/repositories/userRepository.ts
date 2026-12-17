import { initDatabase } from '@/database/sqlite';
import { enqueueSyncItemInTx } from '@/database/repositories/syncQueueRepository';
import { UserProfile } from '@/types/workout';

// Single-user offline identifier used until remote authentication is attached
const DEFAULT_PROFILE_ID = 'local_user';

type ProfileRow = Record<string, unknown>;

/**
 * Maps a raw SQLite row from `user_profile` into a typed `UserProfile`.
 */
const mapProfileRow = (row: ProfileRow): UserProfile => ({
  id: String(row.id),
  name: String(row.name),
  subtitle: String(row.subtitle),
  weightKg: Number(row.weight_kg ?? 70),
  dailyGoalKm: Number(row.daily_goal_km ?? 5),
  updatedAt: Number(row.updated_at),
});

/**
 * Repository for reading and updating the offline-first `user_profile` record.
 */
export const userRepository = {
  /**
   * Loads the local user profile from SQLite, seeding a default profile on first launch.
   */
  async getOrCreateProfile(): Promise<UserProfile> {
    const db = await initDatabase();
    const res = await db.execute(
      `SELECT * FROM user_profile WHERE id = ? LIMIT 1`,
      [DEFAULT_PROFILE_ID]
    );

    if (res.rows.length > 0) {
      return mapProfileRow(res.rows[0]);
    }

    const now = Date.now();
    const defaultProfile: UserProfile = {
      id: DEFAULT_PROFILE_ID,
      name: 'Sourav',
      subtitle: 'Stay Active, Stay Healthy!',
      weightKg: 70,
      dailyGoalKm: 5,
      updatedAt: now,
    };

    await db.execute(
      `INSERT INTO user_profile (id, name, subtitle, weight_kg, daily_goal_km, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        defaultProfile.id,
        defaultProfile.name,
        defaultProfile.subtitle,
        defaultProfile.weightKg,
        defaultProfile.dailyGoalKm,
        defaultProfile.updatedAt,
      ]
    );

    return defaultProfile;
  },

  /**
   * Persists partial profile changes in SQLite and queues an outbox upsert atomically.
   */
  async updateProfile(
    updates: Partial<Pick<UserProfile, 'name' | 'subtitle' | 'weightKg' | 'dailyGoalKm'>>
  ): Promise<UserProfile> {
    const db = await initDatabase();
    const current = await this.getOrCreateProfile();
    const nextProfile: UserProfile = {
      ...current,
      ...updates,
      updatedAt: Date.now(),
    };

    await db.transaction(async tx => {
      await tx.execute(
        `UPDATE user_profile
         SET name = ?, subtitle = ?, weight_kg = ?, daily_goal_km = ?, updated_at = ?
         WHERE id = ?`,
        [
          nextProfile.name,
          nextProfile.subtitle,
          nextProfile.weightKg,
          nextProfile.dailyGoalKm,
          nextProfile.updatedAt,
          nextProfile.id,
        ]
      );

      // Record profile update in the offline sync queue for future backend reconciliation
      await enqueueSyncItemInTx(tx, {
        entityType: 'profile',
        entityId: nextProfile.id,
        action: 'upsert',
        payload: nextProfile,
      });
    });

    return nextProfile;
  },
};
