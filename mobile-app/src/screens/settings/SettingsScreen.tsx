import React, { useState, useEffect, useCallback } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Appbar,
  List,
  TextInput,
  Button,
  Dialog,
  Portal,
  Snackbar,
  Text,
  ActivityIndicator,
  Divider,
} from 'react-native-paper';
import * as SQLite from 'expo-sqlite';
import { useDatabase } from '@/db/provider';
import { getApiBaseUrl, setApiBaseUrl, getOperatorName, setOperatorName, clearAllCache, getLastSyncTime } from '@/config/storage';
import { useAppConfig } from '@/config/ConfigProvider';
import { getPendingSyncCount } from '@/db/queries';
import { syncOfflineOrders } from '@/sync/engine';
import { resetApiClient } from '@/api/client';
import { getConfigs } from '@/api/configs';

const APP_VERSION = '1.0.0';

export default function SettingsScreen() {
  const { db } = useDatabase();
  const { refreshConfig } = useAppConfig();

  // Server config
  const [serverUrl, setServerUrl] = useState('');
  const [editingServer, setEditingServer] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState('');

  // Operator info
  const [operatorName, setOperatorNameState] = useState('');
  const [editingOperator, setEditingOperator] = useState(false);
  const [operatorNameInput, setOperatorNameInput] = useState('');

  // Sync status
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncTime, setLastSyncTimeState] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // System config
  const [systemName, setSystemName] = useState('服装入库销售管理系统');

  // Dialogs
  const [showClearCacheDialog, setShowClearCacheDialog] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

  // Load all settings
  const loadSettings = useCallback(async () => {
    const [url, operator, syncTime, count] = await Promise.all([
      getApiBaseUrl(),
      getOperatorName(),
      getLastSyncTime(),
      db ? getPendingSyncCount(db) : 0,
    ]);
    setServerUrl(url);
    setServerUrlInput(url);
    setOperatorNameState(operator);
    setOperatorNameInput(operator);
    setLastSyncTimeState(syncTime);
    setPendingCount(count);

    // Try to fetch system name from server config
    try {
      const configs = await getConfigs();
      const sysNameConfig = configs.find((c) => c.config_key === 'system_name');
      if (sysNameConfig) {
        setSystemName(sysNameConfig.config_value);
      }
    } catch {
      // Use default system name
    }
  }, [db]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Save server URL
  const handleSaveServerUrl = async () => {
    const trimmed = serverUrlInput.trim();
    if (!trimmed) {
      setSnackbar({ visible: true, message: '服务器地址不能为空' });
      return;
    }
    // Remove trailing slash
    const normalizedUrl = trimmed.replace(/\/+$/, '');
    await setApiBaseUrl(normalizedUrl);
    resetApiClient(); // Reset API client to use new URL
    await refreshConfig();
    setServerUrl(normalizedUrl);
    setEditingServer(false);
    setSnackbar({ visible: true, message: '服务器地址已保存' });
  };

  // Save operator name
  const handleSaveOperatorName = async () => {
    const trimmed = operatorNameInput.trim();
    if (!trimmed) {
      setSnackbar({ visible: true, message: '操作员名称不能为空' });
      return;
    }
    await setOperatorName(trimmed);
    setOperatorNameState(trimmed);
    setEditingOperator(false);
    setSnackbar({ visible: true, message: '操作员名称已保存' });
  };

  // Manual sync
  const handleManualSync = async () => {
    if (!db || isSyncing) return;
    if (pendingCount === 0) {
      setSnackbar({ visible: true, message: '没有待同步的订单' });
      return;
    }

    setIsSyncing(true);
    try {
      const result = await syncOfflineOrders(db);
      const newCount = pendingCount - result.syncedCount;
      setPendingCount(newCount);

      const syncTime = await getLastSyncTime();
      setLastSyncTimeState(syncTime);

      if (result.syncedCount > 0) {
        setSnackbar({ visible: true, message: `成功同步 ${result.syncedCount} 笔订单` });
      }
      if (result.failedCount > 0) {
        setSnackbar({ visible: true, message: `同步失败 ${result.failedCount} 笔: ${result.errors[0]}` });
      }
    } catch (error) {
      setSnackbar({
        visible: true,
        message: error instanceof Error ? error.message : '同步失败',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  // Clear cache
  const handleClearCache = async () => {
    setShowClearCacheDialog(false);
    try {
      await clearAllCache();
      setSnackbar({ visible: true, message: '缓存已清除，请重新配置' });
      // Reload settings (will use defaults)
      loadSettings();
    } catch {
      setSnackbar({ visible: true, message: '清除缓存失败' });
    }
  };

  return (
    <>
      <Appbar.Header>
        <Appbar.Content title="设置" />
      </Appbar.Header>

      <ScrollView style={styles.container}>
        {/* 1. Server Configuration */}
        <List.Section>
          <List.Subheader>服务器配置</List.Subheader>
          {editingServer ? (
            <View style={styles.editSection}>
              <TextInput
                label="服务器地址"
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                mode="outlined"
                keyboardType="url"
                style={styles.input}
                placeholder="http://172.16.1.166:16601"
              />
              <View style={styles.buttonRow}>
                <Button
                  mode="contained"
                  onPress={handleSaveServerUrl}
                  style={styles.button}
                >
                  保存
                </Button>
                <Button
                  mode="outlined"
                  onPress={() => {
                    setEditingServer(false);
                    setServerUrlInput(serverUrl);
                  }}
                  style={styles.button}
                >
                  取消
                </Button>
              </View>
            </View>
          ) : (
            <List.Item
              title="服务器地址"
              description={serverUrl}
              right={() => <List.Icon icon="pencil" />}
              onPress={() => setEditingServer(true)}
            />
          )}
        </List.Section>

        <Divider />

        {/* 2. Operator Info */}
        <List.Section>
          <List.Subheader>操作员信息</List.Subheader>
          {editingOperator ? (
            <View style={styles.editSection}>
              <TextInput
                label="操作员名称"
                value={operatorNameInput}
                onChangeText={setOperatorNameInput}
                mode="outlined"
                style={styles.input}
                placeholder="请输入操作员名称"
              />
              <View style={styles.buttonRow}>
                <Button
                  mode="contained"
                  onPress={handleSaveOperatorName}
                  style={styles.button}
                >
                  保存
                </Button>
                <Button
                  mode="outlined"
                  onPress={() => {
                    setEditingOperator(false);
                    setOperatorNameInput(operatorName);
                  }}
                  style={styles.button}
                >
                  取消
                </Button>
              </View>
            </View>
          ) : (
            <List.Item
              title="当前操作员"
              description={operatorName}
              right={() => <List.Icon icon="pencil" />}
              onPress={() => setEditingOperator(true)}
            />
          )}
        </List.Section>

        <Divider />

        {/* 3. Data Sync */}
        <List.Section>
          <List.Subheader>数据同步</List.Subheader>
          <List.Item
            title="待同步订单"
            description={`${pendingCount} 笔`}
            right={() => <List.Icon icon="sync" />}
          />
          <List.Item
            title="上次同步时间"
            description={lastSyncTime ? new Date(lastSyncTime).toLocaleString('zh-CN') : '从未同步'}
            right={() => <List.Icon icon="clock-outline" />}
          />
          <View style={styles.syncButtonContainer}>
            <Button
              mode="contained"
              onPress={handleManualSync}
              loading={isSyncing}
              disabled={isSyncing || pendingCount === 0}
              icon="sync"
              style={styles.syncButton}
            >
              {isSyncing ? '同步中...' : '手动同步'}
            </Button>
          </View>
        </List.Section>

        <Divider />

        {/* 4. Cache Management */}
        <List.Section>
          <List.Subheader>缓存管理</List.Subheader>
          <List.Item
            title="清除缓存"
            description="清除所有本地缓存数据（服务器地址、操作员信息等）"
            right={() => <List.Icon icon="delete" color="#F44336" />}
            onPress={() => setShowClearCacheDialog(true)}
          />
        </List.Section>

        <Divider />

        {/* 5. About */}
        <List.Section>
          <List.Subheader>关于</List.Subheader>
          <List.Item
            title="系统名称"
            description={systemName}
            right={() => <List.Icon icon="information" />}
          />
          <List.Item
            title="应用版本"
            description={`v${APP_VERSION}`}
            right={() => <List.Icon icon="cellphone" />}
          />
        </List.Section>

        {/* Bottom padding */}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Clear Cache Confirmation Dialog */}
      <Portal>
        <Dialog visible={showClearCacheDialog} onDismiss={() => setShowClearCacheDialog(false)}>
          <Dialog.Title>确认清除缓存</Dialog.Title>
          <Dialog.Content>
            <Text>
              清除缓存将删除所有本地数据，包括服务器地址、操作员信息等。此操作不可撤销。
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowClearCacheDialog(false)}>取消</Button>
            <Button onPress={handleClearCache} textColor="#F44336">
              确认清除
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Snackbar */}
      <Snackbar
        visible={snackbar.visible}
        onDismiss={() => setSnackbar({ ...snackbar, visible: false })}
        duration={3000}
      >
        {snackbar.message}
      </Snackbar>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  editSection: {
    padding: 16,
    backgroundColor: '#fff',
  },
  input: {
    marginBottom: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  button: {
    minWidth: 80,
  },
  syncButtonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  syncButton: {
    borderRadius: 8,
  },
  bottomPadding: {
    height: 32,
  },
});
