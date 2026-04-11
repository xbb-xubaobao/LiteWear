import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PaperProvider, ActivityIndicator, Text } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';

import { ConfigProvider } from './src/config/ConfigProvider';
import { DatabaseProvider, useDatabase } from './src/db/provider';
import { startSyncManager } from './src/sync/manager';
import AppNavigator from './src/navigation/AppNavigator';
import { LGTheme, LGColors } from './src/theme/liquidGlass';

function AppContent() {
  const { db, isReady, error } = useDatabase();
  const [syncManagerStarted, setSyncManagerStarted] = useState(false);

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
        <PaperProvider theme={LGTheme}>
          <StatusBar style="dark" />
          <GestureHandlerRootView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: LGColors.bgBase }}>
            <Text variant="headlineMedium" style={{ color: LGColors.error, marginBottom: 10, fontWeight: '800' }}>数据库初始化失败</Text>
            <Text variant="bodyMedium" style={{ textAlign: 'center', color: LGColors.textSecondary }}>{error}</Text>
          </GestureHandlerRootView>
        </PaperProvider>
      </SafeAreaProvider>
    );
  }

  if (!isReady) {
    return (
      <SafeAreaProvider>
        <PaperProvider theme={LGTheme}>
          <StatusBar style="dark" />
          <GestureHandlerRootView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: LGColors.bgBase }}>
            <ActivityIndicator size="large" color={LGColors.primary} />
            <Text variant="bodyMedium" style={{ marginTop: 16, color: LGColors.textMuted }}>正在初始化...</Text>
          </GestureHandlerRootView>
        </PaperProvider>
      </SafeAreaProvider>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PaperProvider theme={LGTheme}>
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
