import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  API_BASE_URL: '@app_api_base_url',
  FIRST_LAUNCH: '@app_first_launch',
  OPERATOR_NAME: '@app_operator_name',
  LAST_SYNC_TIME: '@app_last_sync_time',
} as const;

export const DEFAULT_API_URL = 'http://172.16.1.166:16601';

export async function getApiBaseUrl(): Promise<string> {
  const url = await AsyncStorage.getItem(STORAGE_KEYS.API_BASE_URL);
  return url || DEFAULT_API_URL;
}

export async function setApiBaseUrl(url: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.API_BASE_URL, url);
}

export async function isFirstLaunch(): Promise<boolean> {
  const flag = await AsyncStorage.getItem(STORAGE_KEYS.FIRST_LAUNCH);
  return flag === null;
}

export async function setFirstLaunchCompleted(): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.FIRST_LAUNCH, 'completed');
}

export async function getOperatorName(): Promise<string> {
  return await AsyncStorage.getItem(STORAGE_KEYS.OPERATOR_NAME) || '默认操作员';
}

export async function setOperatorName(name: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.OPERATOR_NAME, name);
}

export async function getLastSyncTime(): Promise<string | null> {
  return await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC_TIME);
}

export async function setLastSyncTime(time: string): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC_TIME, time);
}

export async function clearAllCache(): Promise<void> {
  await AsyncStorage.clear();
}
