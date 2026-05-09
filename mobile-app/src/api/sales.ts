import { getApiClient, unwrapData } from './client';
import { ApiResponse } from '@/types/api';
import type { Product as ProductType } from '@/types/product';
import type { Order, PriceAdjustment, PaymentStatus, OrderStatus } from '@/types/order';

// Scan barcode to get product info
export async function scanProduct(barcode: string): Promise<ProductType> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<ProductType>>(`/sales/scan`, {
    params: { barcode },
  });
  return unwrapData(response);
}

// Create sales order
export interface CreateOrderPayload {
  items: Array<{
    product_id: number;
    quantity: number;
    unit_price: number;
    subtotal: number;
    barcode: string;
    original_price: number;
  }>;
  total_amount: number;
  discount_amount: number;
  final_amount: number;
  price_adjustments: Array<{
    product_id: number;
    original_price: number;
    adjusted_price: number;
  }>;
  created_by: string;
  customer_name?: string;
  express_no?: string;
  contact_phone?: string;
  remarks?: string;
  payment_status?: PaymentStatus;
  order_status?: OrderStatus;
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const client = await getApiClient();
  const response = await client.post<ApiResponse<Order>>(`/sales/orders`, payload);
  return unwrapData(response);
}

// Get orders list
export interface GetOrdersParams {
  page?: number;
  size?: number;
  date?: string;
  start_date?: string;
  end_date?: string;
}

export async function getOrders(params: GetOrdersParams = {}): Promise<import('@/types/api').PaginatedResponse<Order>> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<import('@/types/api').PaginatedResponse<Order>>>(`/sales/orders`, {
    params: { page: params.page || 1, size: params.size || 20, ...params },
  });
  return unwrapData(response);
}

// Get order detail
export async function getOrderDetail(id: number): Promise<Order> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<Order>>(`/sales/orders/${id}`);
  return unwrapData(response);
}

// Price adjustment
export interface AdjustPricePayload {
  adjustment_type: string; // 'single_item' | 'order_discount'
  order_detail_id?: number;
  original_price: number;
  adjusted_price: number;
  reason?: string;
}

export async function adjustPrice(orderId: number, payload: AdjustPricePayload): Promise<Order> {
  const client = await getApiClient();
  const response = await client.post<ApiResponse<Order>>(
    `/sales/orders/${orderId}/adjust-price`,
    payload
  );
  return unwrapData(response);
}

// Sync offline orders
export async function syncOrders(orders: Array<{
  items: any[];
  total_amount: number;
  discount_amount: number;
  final_amount: number;
  created_by: string;
  created_at: string;
}>): Promise<{ synced_count: number }> {
  const client = await getApiClient();
  const response = await client.post<ApiResponse<{ synced_count: number }>>(
    `/sales/sync/orders`,
    { orders }
  );
  return unwrapData(response);
}

// Update order info
export async function updateOrderInfo(orderId: number, data: {
  customer_name?: string;
  contact_phone?: string;
  express_no?: string;
  remarks?: string;
  payment_status?: PaymentStatus;
  order_status?: OrderStatus;
}): Promise<Order> {
  const client = await getApiClient();
  const response = await client.put<ApiResponse<Order>>(
    `/sales/orders/${orderId}`,
    data
  );
  return unwrapData(response);
}

// Cancel order
export async function cancelOrder(orderId: number): Promise<{
  order_id: number;
  restored_items: Array<{ product_id: number; quantity: number }>;
}> {
  const client = await getApiClient();
  const response = await client.delete<ApiResponse<{
    order_id: number;
    restored_items: Array<{ product_id: number; quantity: number }>;
  }>>(`/sales/orders/${orderId}`);
  return unwrapData(response);
}

// Remove single order detail (refund one item)
export async function removeOrderDetail(
  orderId: number,
  detailId: number
): Promise<{
  order_deleted: boolean;
  order?: Order;
  order_id?: number;
  restored: { product_id: number; quantity: number };
}> {
  const client = await getApiClient();
  const response = await client.delete<ApiResponse<{
    order_deleted: boolean;
    order?: Order;
    order_id?: number;
    restored: { product_id: number; quantity: number };
  }>>(`/sales/orders/${orderId}/details/${detailId}`);
  return unwrapData(response);
}
