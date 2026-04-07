export interface Product {
  id: number;
  barcode: string;
  name: string;
  style_no: string;
  category: string | null;
  size: string | null;
  color: string | null;
  purchase_price: number;
  sale_price: number;
  supplier: string | null;
  fabric1: string | null;
  fabric1_ratio: string | null;
  fabric2: string | null;
  fabric2_ratio: string | null;
  fabric3: string | null;
  fabric3_ratio: string | null;
  fabric4: string | null;
  fabric4_ratio: string | null;
  fabric5: string | null;
  fabric5_ratio: string | null;
  grade: string | null;
  origin: string | null;
  exp1: string | null;
  exp2: string | null;
  exp3: string | null;
  exp4: string | null;
  exp5: string | null;
  exp6: string | null;
  created_at: string;
  updated_at: string;
  is_active: number;
  export_count: number;
  // Joined from inventory
  stock_quantity: number;
  sold_quantity: number;
  in_stock: boolean;
}

export interface InventoryItem {
  id: number;
  product_id: number;
  product_name: string;
  product_barcode: string;
  product_style_no: string;
  product_size: string | null;
  product_color: string | null;
  stock_quantity: number;
  sold_quantity: number;
  last_updated: string;
  exp1: string | null;
  exp2: string | null;
  exp3: string | null;
  exp4: string | null;
  exp5: string | null;
  exp6: string | null;
}
