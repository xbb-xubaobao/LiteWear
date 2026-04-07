export const DB_NAME = 'clothing_sales.db';
export const DB_VERSION = 1;

export const OFFLINE_ORDERS_TABLE = `
  CREATE TABLE IF NOT EXISTS offline_orders (
    local_id TEXT PRIMARY KEY,
    order_no TEXT,
    total_amount REAL NOT NULL,
    discount_amount REAL NOT NULL DEFAULT 0,
    final_amount REAL NOT NULL,
    payment_status TEXT NOT NULL DEFAULT '已确认',
    created_by TEXT NOT NULL,
    created_timestamp INTEGER NOT NULL,
    synced INTEGER NOT NULL DEFAULT 0,
    items_json TEXT NOT NULL,
    adjustments_json TEXT NOT NULL DEFAULT '[]'
  )
`;

export const CREATE_TABLES_SQL = [OFFLINE_ORDERS_TABLE];
