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
import LGIcon from '@/components/LGIcon';
import { resetApiClient } from '@/api/client';
import { getConfigs } from '@/api/configs';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

const APP_VERSION = '1.0.0';

export default function SettingsScreen() {
  const { db } = useDatabase();
  const { refreshConfig } = useAppConfig();

  const [serverUrl, setServerUrl] = useState('');
  const [editingServer, setEditingServer] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState('');

  const [operatorName, setOperatorNameState] = useState('');
  const [editingOperator, setEditingOperator] = useState(false);
  const [operatorNameInput, setOperatorNameInput] = useState('');

  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncTime, setLastSyncTimeState] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  const [systemName, setSystemName] = useState('服装入库销售管理系统');
  const [showClearCacheDialog, setShowClearCacheDialog] = useState(false);
  const [snackbar, setSnackbar] = useState({ visible: false, message: '' });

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

    try {
      const configs = await getConfigs();
      const sysNameConfig = configs.find((c) => c.config_key === 'system_name');
      if (sysNameConfig) {
        setSystemName(sysNameConfig.config_value);
      }
    } catch {
    }
  }, [db]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSaveServerUrl = async () => {
    const trimmed = serverUrlInput.trim();
    if (!trimmed) {
      setSnackbar({ visible: true, message: '服务器地址不能为空' });
      return;
    }
    const normalizedUrl = trimmed.replace(/\/+$/, '');
    await setApiBaseUrl(normalizedUrl);
    resetApiClient();
    await refreshConfig();
    setServerUrl(normalizedUrl);
    setEditingServer(false);
    setSnackbar({ visible: true, message: '服务器地址已保存' });
  };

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

  const handleClearCache = async () => {
    setShowClearCacheDialog(false);
    try {
      await clearAllCache();
      setSnackbar({ visible: true, message: '缓存已清除，请重新配置' });
      loadSettings();
    } catch {
      setSnackbar({ visible: true, message: '清除缓存失败' });
    }
  };

  return (
    <>
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="设置" titleStyle={styles.headerTitle} />
      </Appbar.Header>

      <ScrollView style={styles.container}>
        <View style={styles.sectionHeader}>
          <View style={[styles.sectionDot, { backgroundColor: LGColors.primary }]} />
          <Text style={styles.sectionHeaderText}>服务器配置</Text>
        </View>
        {editingServer ? (
          <View style={[styles.editSection]}>
            <TextInput
              label="服务器地址"
              value={serverUrlInput}
              onChangeText={setServerUrlInput}
              mode="outlined"
              keyboardType="url"
              style={styles.input}
              placeholder="http://172.16.1.166:16601"
              outlineColor={LGColors.border}
              activeOutlineColor={LGColors.primary}
              textColor={LGColors.textPrimary}
              placeholderTextColor={LGColors.textMuted}
            />
            <View style={styles.buttonRow}>
              <Button
                mode="contained"
                onPress={handleSaveServerUrl}
                style={styles.button}
                buttonColor={LGColors.primary}
                textColor="#FFFFFF"
              >
                保存
              </Button>
              <Button
                mode="outlined"
                onPress={() => {
                  setEditingServer(false);
                  setServerUrlInput(serverUrl);
                }}
                style={styles.outlineButton}
                textColor={LGColors.textMuted}
              >
                取消
              </Button>
            </View>
          </View>
        ) : (
          <List.Item
            title="服务器地址"
            description={serverUrl}
            descriptionStyle={{ color: LGColors.textMuted }}
            titleStyle={{ color: LGColors.textPrimary, fontWeight: '600' }}
            right={() => <LGIcon name="pencil" size={22} color={LGColors.primary} />}
            onPress={() => setEditingServer(true)}
            style={styles.listItem}
          />
        )}

        <Divider style={styles.divider} />

        <View style={styles.sectionHeader}>
          <View style={[styles.sectionDot, { backgroundColor: LGColors.secondary }]} />
          <Text style={styles.sectionHeaderText}>操作员信息</Text>
        </View>
        {editingOperator ? (
          <View style={styles.editSection}>
            <TextInput
              label="操作员名称"
              value={operatorNameInput}
              onChangeText={setOperatorNameInput}
              mode="outlined"
              style={styles.input}
              placeholder="请输入操作员名称"
              outlineColor={LGColors.border}
              activeOutlineColor={LGColors.secondary}
              textColor={LGColors.textPrimary}
              placeholderTextColor={LGColors.textMuted}
            />
            <View style={styles.buttonRow}>
              <Button
                mode="contained"
                onPress={handleSaveOperatorName}
                style={styles.button}
                buttonColor={LGColors.primary}
                textColor="#FFFFFF"
              >
                保存
              </Button>
              <Button
                mode="outlined"
                onPress={() => {
                  setEditingOperator(false);
                  setOperatorNameInput(operatorName);
                }}
                style={styles.outlineButton}
                textColor={LGColors.textMuted}
              >
                取消
              </Button>
            </View>
          </View>
        ) : (
          <List.Item
            title="当前操作员"
            description={operatorName}
            descriptionStyle={{ color: LGColors.textMuted }}
            titleStyle={{ color: LGColors.textPrimary, fontWeight: '600' }}
            right={() => <LGIcon name="pencil" size={22} color={LGColors.secondary} />}
            onPress={() => setEditingOperator(true)}
            style={styles.listItem}
          />
        )}

        <Divider style={styles.divider} />

        <View style={styles.sectionHeader}>
          <View style={[styles.sectionDot, { backgroundColor: LGColors.accent }]} />
          <Text style={styles.sectionHeaderText}>数据同步</Text>
        </View>
        <List.Item
          title="待同步订单"
          description={`${pendingCount} 笔`}
          descriptionStyle={{ color: LGColors.textMuted }}
          titleStyle={{ color: LGColors.textPrimary, fontWeight: '600' }}
          right={() => <LGIcon name="sync" size={22} color={LGColors.accent} />}
          style={styles.listItem}
        />
        <List.Item
          title="上次同步时间"
          description={lastSyncTime ? new Date(lastSyncTime).toLocaleString('zh-CN') : '从未同步'}
          descriptionStyle={{ color: LGColors.textMuted }}
          titleStyle={{ color: LGColors.textPrimary, fontWeight: '600' }}
          right={() => <LGIcon name="clock-outline" size={22} color={LGColors.textMuted} />}
          style={styles.listItem}
        />
        <View style={styles.syncButtonContainer}>
          <Button
            mode="contained"
            onPress={handleManualSync}
            loading={isSyncing}
            disabled={isSyncing || pendingCount === 0}
            icon="sync"
            style={styles.syncButton}
            buttonColor={LGColors.accent}
            textColor={LGColors.textOnAccent}
          >
            {isSyncing ? '同步中...' : '手动同步'}
          </Button>
        </View>

        <Divider style={styles.divider} />

        <View style={styles.sectionHeader}>
          <View style={[styles.sectionDot, { backgroundColor: LGColors.error }]} />
          <Text style={styles.sectionHeaderText}>缓存管理</Text>
        </View>
        <List.Item
          title="清除缓存"
          description="清除所有本地缓存数据"
          descriptionStyle={{ color: LGColors.textMuted }}
          titleStyle={{ color: LGColors.error, fontWeight: '600' }}
          right={() => <LGIcon name="delete" size={22} color={LGColors.error} />}
          onPress={() => setShowClearCacheDialog(true)}
          style={styles.listItem}
        />

        <Divider style={styles.divider} />

        <View style={styles.sectionHeader}>
          <View style={[styles.sectionDot, { backgroundColor: LGColors.chipPurple }]} />
          <Text style={styles.sectionHeaderText}>关于</Text>
        </View>
        <List.Item
          title="系统名称"
          description={systemName}
          descriptionStyle={{ color: LGColors.textMuted }}
          titleStyle={{ color: LGColors.textPrimary, fontWeight: '600' }}
          right={() => <LGIcon name="information" size={22} color={LGColors.chipPurple} />}
          style={styles.listItem}
        />
        <List.Item
          title="应用版本"
          description={`v${APP_VERSION}`}
          descriptionStyle={{ color: LGColors.textMuted }}
          titleStyle={{ color: LGColors.textPrimary, fontWeight: '600' }}
          right={() => <LGIcon name="cellphone" size={22} color={LGColors.chipPurple} />}
          style={styles.listItem}
        />

        <View style={styles.bottomPadding} />
      </ScrollView>

      <Portal>
        <Dialog visible={showClearCacheDialog} onDismiss={() => setShowClearCacheDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>确认清除缓存</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              清除缓存将删除所有本地数据，包括服务器地址、操作员信息等。此操作不可撤销。
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowClearCacheDialog(false)} textColor={LGColors.textMuted}>取消</Button>
            <Button onPress={handleClearCache} textColor={LGColors.error}>确认清除</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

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
    backgroundColor: LGColors.bgBase,
  },
  header: {
    backgroundColor: LGColors.bgCardSolid,
    borderBottomWidth: 1,
    borderBottomColor: LGColors.borderSubtle,
    elevation: 0,
  },
  headerTitle: {
    color: LGColors.textPrimary,
    fontWeight: '700',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 4,
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  sectionHeaderText: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: LGColors.textMuted,
  },
  listItem: {
    backgroundColor: 'transparent',
  },
  editSection: {
    padding: 16,
    backgroundColor: LGColors.bgCardSolid,
    marginHorizontal: 12,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
  },
  input: {
    marginBottom: 12,
    backgroundColor: LGColors.bgInput,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  button: {
    minWidth: 80,
    borderRadius: LGRadius.pill,
  },
  outlineButton: {
    minWidth: 80,
    borderRadius: LGRadius.pill,
    borderColor: LGColors.borderStrong,
  },
  divider: {
    backgroundColor: LGColors.borderSubtle,
    marginHorizontal: 16,
  },
  syncButtonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  syncButton: {
    borderRadius: LGRadius.pill,
  },
  bottomPadding: {
    height: 32,
  },
  dialog: { backgroundColor: LGColors.bgCardSolid, borderColor: LGColors.borderSubtle, borderWidth: 1, borderRadius: LGRadius.lg },
  dialogTitle: { color: LGColors.textPrimary },
  dialogText: { color: LGColors.textSecondary, fontSize: 14 },
});
