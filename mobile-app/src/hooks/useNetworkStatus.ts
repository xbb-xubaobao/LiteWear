import { useState, useEffect, useCallback } from 'react';
import NetInfo from '@react-native-community/netinfo';

interface NetworkState {
  isConnected: boolean;
  isWifi: boolean;
  type: string | null;
}

export function useNetworkStatus(): NetworkState & { checkConnection: () => Promise<boolean> } {
  const [state, setState] = useState<NetworkState>({
    isConnected: false,
    isWifi: false,
    type: null,
  });

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(netState => {
      setState({
        isConnected: !!netState.isConnected,
        isWifi: netState.type === 'wifi',
        type: netState.type,
      });
    });

    // Initial check
    NetInfo.fetch().then(netState => {
      setState({
        isConnected: !!netState.isConnected,
        isWifi: netState.type === 'wifi',
        type: netState.type,
      });
    });

    return unsubscribe;
  }, []);

  const checkConnection = useCallback(async (): Promise<boolean> => {
    const netState = await NetInfo.fetch();
    return !!netState.isConnected;
  }, []);

  return { ...state, checkConnection };
}
