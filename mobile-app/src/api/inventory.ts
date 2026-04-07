import { getApiClient, unwrapData } from './client';
import { ApiResponse } from '@/types/api';
import { InventoryItem } from '@/types/product';

// Get inventory by barcode
export async function getInventoryByBarcode(barcode: string): Promise<InventoryItem> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<InventoryItem>>(
    `/inventory/barcode/${barcode}`
  );
  return unwrapData(response);
}

// Get inventory check list
export async function getInventoryCheck(params: { page?: number; size?: number } = {}): Promise<InventoryItem[]> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<InventoryItem[]>>(`/inventory/check`, {
    params: { page: params.page || 1, size: params.size || 50 },
  });
  return unwrapData(response);
}
