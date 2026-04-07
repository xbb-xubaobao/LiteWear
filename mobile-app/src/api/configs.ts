import { getApiClient, unwrapData } from './client';
import { ApiResponse } from '@/types/api';

export interface ConfigItem {
  id: number;
  config_key: string;
  config_value: string;
  description: string | null;
  exp1: string | null;
  exp2: string | null;
  exp3: string | null;
  exp4: string | null;
  exp5: string | null;
  exp6: string | null;
}

export async function getConfigs(): Promise<ConfigItem[]> {
  const client = await getApiClient();
  const response = await client.get<ApiResponse<ConfigItem[]>>(`/configs`);
  return unwrapData(response);
}

export async function updateConfig(key: string, value: string): Promise<ConfigItem> {
  const client = await getApiClient();
  const response = await client.put<ApiResponse<ConfigItem>>(`/configs`, {
    config_key: key,
    config_value: value,
  });
  return unwrapData(response);
}
