import { initDatabase } from '@/database/sqlite';
import {
  SyncActionType,
  SyncEntityType,
  SyncQueueItem,
  SyncStatus,
} from '@/types/workout';
import { generateId } from '@/utils/formatters';
import { Transaction } from '@op-engineering/op-sqlite';

type SyncRow = Record<string, unknown>;

const mapSyncRow = (row: SyncRow): SyncQueueItem => ({
  id: String(row.id),
  entityType: row.entity_type as SyncEntityType,
  entityId: String(row.entity_id),
  action: row.action as SyncActionType,
  payload: String(row.payload),
  status: row.status as SyncStatus,
  retryCount: Number(row.retry_count ?? 0),
  lastError: row.last_error != null ? String(row.last_error) : null,
  createdAt: Number(row.created_at),
  updatedAt: Number(row.updated_at),
});

export const enqueueSyncItemInTx = async (
  tx: Transaction,
  params: {
    entityType: SyncEntityType;
    entityId: string;
    action: SyncActionType;
    payload: unknown;
  }
): Promise<void> => {
  const now = Date.now();
  const id = generateId('sync');

  // Coalesce pending operations for the same entity so offline queue stays compact
  await tx.execute(
    `DELETE FROM sync_queue WHERE entity_type = ? AND entity_id = ? AND status = 'pending'`,
    [params.entityType, params.entityId]
  );

  await tx.execute(
    `INSERT INTO sync_queue (
      id, entity_type, entity_id, action, payload, status, retry_count, last_error, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'pending', 0, NULL, ?, ?)`,
    [
      id,
      params.entityType,
      params.entityId,
      params.action,
      JSON.stringify(params.payload),
      now,
      now,
    ]
  );
};

export const syncQueueRepository = {
  async getPendingItems(): Promise<SyncQueueItem[]> {
    const db = await initDatabase();
    const res = await db.execute(
      `SELECT * FROM sync_queue WHERE status IN ('pending', 'failed') ORDER BY created_at ASC`
    );
    return res.rows.map(mapSyncRow);
  },

  async getPendingCount(): Promise<number> {
    const db = await initDatabase();
    const res = await db.execute(
      `SELECT COUNT(*) as total FROM sync_queue WHERE status IN ('pending', 'failed')`
    );
    return Number(res.rows[0]?.total ?? 0);
  },

  async markItemSynced(id: string): Promise<void> {
    const db = await initDatabase();
    await db.execute(
      `UPDATE sync_queue SET status = 'synced', updated_at = ? WHERE id = ?`,
      [Date.now(), id]
    );
  },

  async markItemFailed(id: string, errorMessage: string): Promise<void> {
    const db = await initDatabase();
    await db.execute(
      `UPDATE sync_queue
       SET status = 'failed', retry_count = retry_count + 1, last_error = ?, updated_at = ?
       WHERE id = ?`,
      [errorMessage, Date.now(), id]
    );
  },

  async clearSyncedItems(): Promise<void> {
    const db = await initDatabase();
    await db.execute(`DELETE FROM sync_queue WHERE status = 'synced'`);
  },
};
