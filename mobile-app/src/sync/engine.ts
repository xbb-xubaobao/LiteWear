import * as SQLite from 'expo-sqlite';
import { syncOrders } from '@/api/sales';
import { getPendingSyncOrders, markOrderSynced } from '@/db/queries';
import { setLastSyncTime } from '@/config/storage';

const BATCH_SIZE = 10;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

export interface SyncResult {
  syncedCount: number;
  failedCount: number;
  errors: string[];
}

/**
 * Sync all pending offline orders to the server.
 * Processes orders in batches, retries on failure, and tracks results.
 */
export async function syncOfflineOrders(db: SQLite.SQLiteDatabase): Promise<SyncResult> {
  const result: SyncResult = {
    syncedCount: 0,
    failedCount: 0,
    errors: [],
  };

  // 1. Get all pending orders
  const pendingOrders = await getPendingSyncOrders(db);

  if (pendingOrders.length === 0) {
    return result;
  }

  // 2. Group into batches
  const batches: typeof pendingOrders[] = [];
  for (let i = 0; i < pendingOrders.length; i += BATCH_SIZE) {
    batches.push(pendingOrders.slice(i, i + BATCH_SIZE));
  }

  // 3. Process each batch
  for (const batch of batches) {
    const batchPayload = batch.map((order) => ({
      items: JSON.parse(order.items_json),
      total_amount: order.total_amount,
      discount_amount: order.discount_amount,
      final_amount: order.final_amount,
      created_by: order.created_by,
      created_at: new Date(order.created_timestamp).toISOString(),
    }));

    let batchSuccess = false;
    let lastError: string | null = null;

    // 4. Retry logic
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        await syncOrders(batchPayload);
        batchSuccess = true;
        break;
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
        if (attempt < MAX_RETRIES) {
          await sleep(RETRY_DELAY_MS);
        }
      }
    }

    if (batchSuccess) {
      // 5. Mark all orders in batch as synced
      for (const order of batch) {
        await markOrderSynced(db, order.local_id);
      }
      result.syncedCount += batch.length;
    } else {
      // 6. Track failures
      result.failedCount += batch.length;
      result.errors.push(
        `批量同步失败 (${batch.length} 笔订单): ${lastError ?? '未知错误'}`
      );
    }
  }

  // 7. Update last sync time
  const now = new Date().toISOString();
  await setLastSyncTime(now);

  return result;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
