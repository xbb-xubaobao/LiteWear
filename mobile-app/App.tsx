import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, MD3LightTheme, ActivityIndicator, Text, Portal } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';

import { ConfigProvider } from './src/config/ConfigProvider';
import { DatabaseProvider, useDatabase } from './src/db/provider';
import { startSyncManager } from './src/sync/manager';
import AppNavigator from './src/navigation/AppNavigator';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#1976D2',
    accent: '#FF9800',
  },
};

// Inner app component that has access to database context
function AppContent() {
  const { db, isReady, error } = useDatabase();
  const [syncManagerStarted, setSyncManagerStarted] = useState(false);

  // Start sync manager when database is ready
  useEffect(() => {
    if (db && isReady && !syncManagerStarted) {
      const cleanup = startSyncManager(db);
      setSyncManagerStarted(true);
      return cleanup;
    }
  }, [db, isReady, syncManagerStarted]);

  if (error) {
    return (
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <StatusBar style="auto" />
          <GestureHandlerRootView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <Text variant="headlineMedium" style={{ color: 'red', marginBottom: 10 }}>数据库初始化失败</Text>
            <Text variant="bodyMedium" style={{ textAlign: 'center' }}>{error}</Text>
          </GestureHandlerRootView>
        </PaperProvider>
      </SafeAreaProvider>
    );
  }

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <StatusBar style="auto" />
          <GestureHandlerRootView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            <ActivityIndicator size="large" />
            <Text variant="bodyMedium" style={{ marginTop: 16 }}>正在初始化...</Text>
          </GestureHandlerRootView>
        </PaperProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <>
      <StatusBar style="auto" />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={theme}>
          <ConfigProvider>
            <DatabaseProvider>
              <AppContent />
            </DatabaseProvider>
          </ConfigProvider>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
