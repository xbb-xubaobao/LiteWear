import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { getApiBaseUrl, setApiBaseUrl, isFirstLaunch, setFirstLaunchCompleted } from './storage';

interface AppConfig {
  apiBaseUrl: string;
  isConfigured: boolean;
  isFirstLaunch: boolean;
  updateApiUrl: (url: string) => Promise<void>;
  markFirstLaunchCompleted: () => Promise<void>;
  refreshConfig: () => Promise<void>;
}

const ConfigContext = createContext<AppConfig | null>(null);

export function ConfigProvider({ children }: { children: ReactNode }) {
  const [apiBaseUrl, setApiBaseUrlState] = useState<string>('');
  const [isConfigured, setIsConfigured] = useState(false);
  const [isFirstLaunchState, setIsFirstLaunchState] = useState(false);

  const refreshConfig = useCallback(async () => {
    const url = await getApiBaseUrl();
    const firstLaunch = await isFirstLaunch();
    setApiBaseUrlState(url);
    setIsConfigured(!!url);
    setIsFirstLaunchState(firstLaunch);
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  const updateApiUrl = async (url: string) => {
    await setApiBaseUrl(url);
    setApiBaseUrlState(url);
    setIsConfigured(true);
  };

  const markFirstLaunchCompleted = async () => {
    await setFirstLaunchCompleted();
    setIsFirstLaunchState(false);
  };

  return (
    <ConfigContext.Provider value={{
      apiBaseUrl,
      isConfigured,
      isFirstLaunch: isFirstLaunchState,
      updateApiUrl,
      markFirstLaunchCompleted,
      refreshConfig,
    }}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useAppConfig() {
  const context = useContext(ConfigContext);
  if (!context) {
    throw new Error('useAppConfig must be used within ConfigProvider');
  }
  return context;
}
