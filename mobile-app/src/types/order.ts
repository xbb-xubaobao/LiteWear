export type PaymentStatus = 'unpaid' | 'paid' | 'partial' | 'refunded' | 'cancelled';
export type OrderStatus = 'confirmed' | 'shipped' | 'completed' | 'cancelled';

export interface OrderItem {
  id?: number;
  product_id: number;
  product_name?: string;
  product_barcode?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  barcode: string;
  style_no?: string;
  size?: string;
  color?: string;
  // For offline tracking
  local_id?: string;
}

export interface Order {
  id?: number;
  order_no?: string;
  items: OrderItem[];
  item_count?: number;
  total_quantity?: number;
  total_amount: number;
  discount_amount: number;
  final_amount: number;
  payment_status: PaymentStatus;
  order_status?: OrderStatus;
  created_at?: string;
  created_by?: string;
  synced?: number;
  adjustments?: PriceAdjustment[];
  local_id?: string;
  created_timestamp?: number;
  customer_name?: string;
  express_no?: string;
  contact_phone?: string;
  remarks?: string;
}

export interface PriceAdjustment {
  id?: number;
  order_id?: number;
  order_detail_id?: number | null;
  original_price: number;
  adjusted_price: number;
  adjustment_type: string; // 'single_item' | 'order_discount'
  reason?: string;
  created_at?: string;
  exp1?: string;
}

// Offline order schema for SQLite
export interface OfflineOrder {
  local_id: string; // UUID
  order_no: string | null; // null until synced
  total_amount: number;
  discount_amount: number;
  final_amount: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  created_by: string;
  created_timestamp: number;
  synced: number; // 0 or 1
  items_json: string; // JSON string of OrderItem[]
  adjustments_json: string; // JSON string of PriceAdjustment[]
}
