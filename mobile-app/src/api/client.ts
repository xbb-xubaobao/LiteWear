import axios, { AxiosInstance, AxiosError } from 'axios';
import { getApiBaseUrl } from '@/config/storage';
import { ApiResponse } from '@/types/api';

let apiInstance: AxiosInstance | null = null;

export async function getApiClient(): Promise<AxiosInstance> {
  if (apiInstance) {
    return apiInstance;
  }

  const baseUrl = await getApiBaseUrl();

  apiInstance = axios.create({
    baseURL: `${baseUrl}/api/v1`,
    timeout: 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Response interceptor
  apiInstance.interceptors.response.use(
    (response) => {
      const data = response.data as ApiResponse;
      if (data.code !== 200) {
        return Promise.reject(new Error(data.message || '请求失败'));
      }
      return response;
    },
    (error: AxiosError) => {
      let message = '网络错误，请检查连接';
      const responseData = error.response?.data as ApiResponse | undefined;
      if (responseData?.message) {
        message = responseData.message;
      } else if (error.code === 'ECONNABORTED') {
        message = '请求超时，请检查网络';
      } else if (!error.response) {
        message = '无法连接到服务器';
      } else if (error.response.status >= 500) {
        message = '服务器错误';
      } else if (error.response.status === 404) {
        message = '请求的资源不存在';
      }
      return Promise.reject(new Error(message));
    }
  );

  return apiInstance;
}

export function resetApiClient() {
  apiInstance = null;
}

// Helper to unwrap API response
export function unwrapData<T>(response: { data: ApiResponse<T> }): T {
  return response.data.data;
}
