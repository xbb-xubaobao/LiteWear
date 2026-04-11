import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Text, IconButton, Badge } from 'react-native-paper';
import * as SQLite from 'expo-sqlite';
import { getPendingSyncCount } from '@/db/queries';
import { syncOfflineOrders } from '@/sync/engine';
import { LGColors, LGRadius } from '@/theme/liquidGlass';

type BannerState = 'hidden' | 'pending' | 'syncing' | 'success' | 'error';

interface SyncBannerProps {
  db: SQLite.SQLiteDatabase;
  onSyncComplete?: (result: { syncedCount: number; failedCount: number }) => void;
}

const SUCCESS_DISPLAY_DURATION = 2000;

export default function SyncBanner({ db, onSyncComplete }: SyncBannerProps) {
  const [state, setState] = useState<BannerState>('hidden');
  const [pendingCount, setPendingCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const refreshCount = useCallback(async () => {
    const count = await getPendingSyncCount(db);
    setPendingCount(count);
    if (count === 0 && state !== 'success' && state !== 'error') {
      setState('hidden');
    } else if (count > 0 && state === 'hidden') {
      setState('pending');
    }
  }, [db, state]);

  useEffect(() => {
    refreshCount();
  }, [refreshCount]);

  const handleSync = useCallback(async () => {
    if (state === 'syncing') return;

    setState('syncing');
    setErrorMessage('');

    try {
      const result = await syncOfflineOrders(db);
      setPendingCount((prev) => prev - result.syncedCount);

      if (result.syncedCount > 0) {
        setState('success');
        onSyncComplete?.(result);

        setTimeout(() => {
          setState('hidden');
          refreshCount();
        }, SUCCESS_DISPLAY_DURATION);
      } else if (result.failedCount > 0) {
        setState('error');
        setErrorMessage(result.errors[0] || '同步失败');
      } else {
        setState('hidden');
        onSyncComplete?.(result);
      }
    } catch (error) {
      setState('error');
      setErrorMessage(error instanceof Error ? error.message : '同步失败，请重试');
    }
  }, [db, state, onSyncComplete, refreshCount]);

  if (state === 'hidden') {
    return null;
  }

  return (
    <View style={[styles.container, getBackgroundColor(state)]}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          {state === 'syncing' && (
            <ActivityIndicator size="small" color={LGColors.textPrimary} />
          )}
          {state === 'success' && (
            <IconButton icon="check-circle" size={18} iconColor={LGColors.textPrimary} style={styles.icon} />
          )}
          {state === 'error' && (
            <IconButton icon="alert-circle" size={18} iconColor={LGColors.textPrimary} style={styles.icon} />
          )}
          {state === 'pending' && (
            <IconButton icon="sync" size={18} iconColor={LGColors.textPrimary} style={styles.icon} />
          )}
        </View>

        <View style={styles.textContainer}>
          {state === 'pending' && (
            <Text style={styles.text}>
              {pendingCount} 笔订单待同步
            </Text>
          )}
          {state === 'syncing' && (
            <Text style={styles.text}>正在同步中...</Text>
          )}
          {state === 'success' && (
            <Text style={styles.text}>同步成功</Text>
          )}
          {state === 'error' && (
            <Text style={styles.text}>{errorMessage}</Text>
          )}
        </View>

        {state === 'pending' && (
          <TouchableOpacity style={styles.syncButton} onPress={handleSync} activeOpacity={0.7}>
            <Text style={styles.syncButtonText}>立即同步</Text>
          </TouchableOpacity>
        )}
        {state === 'error' && (
          <TouchableOpacity style={styles.syncButton} onPress={handleSync} activeOpacity={0.7}>
            <Text style={styles.syncButtonText}>重试</Text>
          </TouchableOpacity>
        )}
      </View>

      {state === 'pending' && pendingCount > 0 && (
        <Badge style={styles.badge} size={18}>
          {pendingCount > 99 ? '99+' : pendingCount}
        </Badge>
      )}
    </View>
  );
}

function getBackgroundColor(state: BannerState): object {
  switch (state) {
    case 'pending':
      return { backgroundColor: LGColors.warning };
    case 'syncing':
      return { backgroundColor: LGColors.secondary };
    case 'success':
      return { backgroundColor: LGColors.success };
    case 'error':
      return { backgroundColor: LGColors.error };
    default:
      return { backgroundColor: LGColors.warning };
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 44,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  icon: {
    margin: 0,
    padding: 0,
  },
  textContainer: {
    flex: 1,
  },
  text: {
    color: LGColors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  syncButton: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: LGRadius.pill,
    marginLeft: 8,
  },
  syncButtonText: {
    color: LGColors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: LGColors.primary,
  },
});
