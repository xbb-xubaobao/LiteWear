import * as SQLite from 'expo-sqlite';
import { OfflineOrder, Order, OrderItem, PriceAdjustment } from '@/types/order';
import { generateLocalId } from '@/utils/barcode';

// Insert offline order
export async function insertOfflineOrder(
  db: SQLite.SQLiteDatabase,
  order: {
    items: OrderItem[];
    total_amount: number;
    discount_amount: number;
    final_amount: number;
    created_by: string;
  }
): Promise<string> {
  const localId = generateLocalId();
  const now = Date.now();

  await db.runAsync(
    `INSERT INTO offline_orders (local_id, order_no, total_amount, discount_amount, final_amount, payment_status, created_by, created_timestamp, synced, items_json, adjustments_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    localId,
    null, // order_no will be assigned after sync
    order.total_amount,
    order.discount_amount,
    order.final_amount,
    '已确认',
    order.created_by,
    now,
    0, // not synced
    JSON.stringify(order.items),
    JSON.stringify([]) // no adjustments yet
  );

  return localId;
}

// Get pending sync orders
export async function getPendingSyncOrders(db: SQLite.SQLiteDatabase): Promise<OfflineOrder[]> {
  const rows = await db.getAllAsync<OfflineOrder>(
    'SELECT * FROM offline_orders WHERE synced = 0 ORDER BY created_timestamp ASC'
  );
  return rows || [];
}

// Get all offline orders
export async function getAllOfflineOrders(db: SQLite.SQLiteDatabase): Promise<OfflineOrder[]> {
  const rows = await db.getAllAsync<OfflineOrder>(
    'SELECT * FROM offline_orders ORDER BY created_timestamp DESC'
  );
  return rows || [];
}

// Mark order as synced
export async function markOrderSynced(
  db: SQLite.SQLiteDatabase,
  localId: string,
  orderNo?: string
): Promise<void> {
  if (orderNo) {
    await db.runAsync(
      'UPDATE offline_orders SET synced = 1, order_no = ? WHERE local_id = ?',
      orderNo,
      localId
    );
  } else {
    await db.runAsync(
      'UPDATE offline_orders SET synced = 1 WHERE local_id = ?',
      localId
    );
  }
}

// Delete offline order
export async function deleteOfflineOrder(
  db: SQLite.SQLiteDatabase,
  localId: string
): Promise<void> {
  await db.runAsync('DELETE FROM offline_orders WHERE local_id = ?', localId);
}

// Get pending sync count
export async function getPendingSyncCount(db: SQLite.SQLiteDatabase): Promise<number> {
  const result = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM offline_orders WHERE synced = 0'
  );
  return result?.count || 0;
}

// Parse offline order to Order object
export function parseOfflineOrder(offlineOrder: OfflineOrder): Order {
  return {
    local_id: offlineOrder.local_id,
    order_no: offlineOrder.order_no || undefined,
    items: JSON.parse(offlineOrder.items_json) as OrderItem[],
    total_amount: offlineOrder.total_amount,
    discount_amount: offlineOrder.discount_amount,
    final_amount: offlineOrder.final_amount,
    payment_status: offlineOrder.payment_status,
    synced: offlineOrder.synced,
    adjustments: JSON.parse(offlineOrder.adjustments_json) as PriceAdjustment[],
    created_timestamp: offlineOrder.created_timestamp,
    created_by: offlineOrder.created_by,
  };
}
