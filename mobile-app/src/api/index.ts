import { getApiClient, unwrapData } from './client';
import { ApiResponse, PaginatedResponse } from '@/types/api';
import type { Product } from '@/types/product';

export interface ProductListParams {
  page?: number;
  size?: number;
  keyword?: string;
  date_from?: string;
  date_to?: string;
  export_count_min?: number;
  export_count_max?: number;
}

export interface ProductSummary {
  total_style_count: number;
  total_piece_count: number;
  in_stock_style_count: number;
  in_stock_piece_count: number;
}

export async function getProductList(params: ProductListParams = {}): Promise<PaginatedResponse<Product>> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<PaginatedResponse<Product>>>('/products', {
    params: { page: params.page || 1, size: params.size || 20, ...params },
  });
  return unwrapData(response);
}

export async function getProductSummary(): Promise<ProductSummary> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<ProductSummary>>('/products/summary');
  return unwrapData(response);
}

export async function getProductById(productId: number): Promise<Product> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<Product>>(`/products/id/${productId}`);
  return unwrapData(response);
}

export interface CreateProductPayload {
  name: string;
  barcode?: string;
  style_no: string;
  category?: string;
  color?: string;
  size?: string;
  purchase_price?: number;
  sale_price?: number;
  supplier?: string;
  stock_quantity?: number;
  fabric1?: string;
  fabric1_ratio?: string;
  fabric2?: string;
  fabric2_ratio?: string;
  fabric3?: string;
  fabric3_ratio?: string;
  fabric4?: string;
  fabric4_ratio?: string;
  fabric5?: string;
  fabric5_ratio?: string;
  grade?: string;
  origin?: string;
}

export async function createProduct(payload: CreateProductPayload): Promise<Product> {
  const client = await getApiClient();
  const response = await client.post<ApiResponse<Product>>('/products', payload);
  return unwrapData(response);
}

export async function updateProduct(productId: number, payload: Partial<CreateProductPayload>): Promise<Product> {
  const client = await getApiClient();
  const response = await client.put<ApiResponse<Product>>(`/products/${productId}`, payload);
  return unwrapData(response);
}

export async function deleteProduct(productId: number): Promise<void> {
  const client = await getApiClient();
  await client.delete(`/products/${productId}`);
}

export async function generateStyleNo(): Promise<{ style_no: string }> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<{ style_no: string }>>('/products/generate-style-no');
  return unwrapData(response);
}