import React, { useState, useEffect } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import {
  Appbar,
  Text,
  Button,
  FAB,
  Card,
  Snackbar,
  ActivityIndicator,
  Divider,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCartStore } from '@/hooks/useCartStore';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { formatCurrency } from '@/utils/format';
import { getPendingSyncCount } from '@/db/queries';
import { useDatabase } from '@/db/provider';

type SalesStackParamList = {
  SalesHome: undefined;
  SalesScan: undefined;
  SalesCheckout: undefined;
};

type SalesHomeNavigationProp = NativeStackNavigationProp<SalesStackParamList, 'SalesHome'>;

export default function HomeScreen() {
  const navigation = useNavigation<SalesHomeNavigationProp>();
  const { db, isReady: dbReady } = useDatabase();
  const { isConnected } = useNetworkStatus();
  const itemCount = useCartStore((state) => state.itemCount());
  const totalAmount = useCartStore((state) => state.totalAmount());
  const isEmpty = useCartStore((state) => state.isEmpty());

  const [pendingCount, setPendingCount] = useState(0);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  useEffect(() => {
    async function fetchPendingCount() {
      if (db && dbReady) {
        try {
          const count = await getPendingSyncCount(db);
          setPendingCount(count);
        } catch {
          // ignore
        }
      }
    }
    fetchPendingCount();
  }, [db, dbReady]);

  const handleNavigateToScan = () => {
    navigation.navigate('SalesScan');
  };

  const handleNavigateToCheckout = () => {
    if (isEmpty) {
      setSnackbarMessage('购物车为空，请先扫码添加商品');
      setSnackbarVisible(true);
      return;
    }
    navigation.navigate('SalesCheckout');
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="销售收银" titleStyle={styles.headerTitle} />
        {pendingCount > 0 && (
          <Appbar.Action
            icon="sync-alert"
            color="#f59e0b"
            onPress={() => {
              setSnackbarMessage(`有 ${pendingCount} 笔订单待同步`);
              setSnackbarVisible(true);
            }}
          />
        )}
      </Appbar.Header>

      {/* Main Content */}
      <View style={styles.content}>
        {/* Cart Summary Card */}
        <Card style={styles.summaryCard} elevation={2}>
          <Card.Content>
            <Text variant="titleMedium" style={styles.summaryTitle}>
              当前购物车
            </Text>
            <Divider style={styles.divider} />
            <View style={styles.summaryRow}>
              <View style={styles.summaryItem}>
                <Text variant="bodySmall" style={styles.summaryLabel}>
                  商品数量
                </Text>
                <Text variant="headlineMedium" style={styles.summaryValue}>
                  {itemCount}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Text variant="bodySmall" style={styles.summaryLabel}>
                  合计金额
                </Text>
                <Text variant="headlineMedium" style={styles.summaryAmount}>
                  {formatCurrency(totalAmount)}
                </Text>
              </View>
            </View>
            <Button
              mode="contained"
              onPress={handleNavigateToCheckout}
              disabled={isEmpty}
              style={[
                styles.checkoutButton,
                isEmpty && styles.checkoutButtonDisabled,
              ]}
              buttonColor={isEmpty ? '#9ca3af' : undefined}
              icon="cash-register"
            >
              去结算
            </Button>
          </Card.Content>
        </Card>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Text variant="titleMedium" style={styles.quickActionsTitle}>
            快捷操作
          </Text>
          <Button
            mode="outlined"
            icon="barcode-scan"
            onPress={handleNavigateToScan}
            style={styles.quickActionButton}
            contentStyle={styles.quickActionButtonContent}
          >
            扫码入库
          </Button>
        </View>

        {/* Network Status Indicator */}
        <View style={styles.networkStatus}>
          {isConnected ? (
            <View style={styles.statusBadge}>
              <View style={[styles.statusDot, styles.statusDotOnline]} />
              <Text variant="bodySmall" style={styles.statusText}>
                在线模式
              </Text>
            </View>
          ) : (
            <View style={styles.statusBadge}>
              <View style={[styles.statusDot, styles.statusDotOffline]} />
              <Text variant="bodySmall" style={styles.statusText}>
                离线模式
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* FAB - Scan Button */}
      <FAB
        icon="barcode-scan"
        style={styles.fab}
        onPress={handleNavigateToScan}
        label="扫码"
        animated
      />

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    elevation: 2,
  },
  headerTitle: {
    fontWeight: '700',
    fontSize: 20,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  summaryCard: {
    borderRadius: 12,
    marginBottom: 16,
  },
  summaryTitle: {
    fontWeight: '600',
    marginBottom: 8,
  },
  divider: {
    marginVertical: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#6b7280',
    marginBottom: 4,
  },
  summaryValue: {
    fontWeight: '700',
    color: '#1f2937',
  },
  summaryAmount: {
    fontWeight: '700',
    color: '#2563eb',
  },
  checkoutButton: {
    borderRadius: 8,
    paddingVertical: 4,
  },
  checkoutButtonDisabled: {
    opacity: 0.6,
  },
  quickActions: {
    marginBottom: 16,
  },
  quickActionsTitle: {
    fontWeight: '600',
    marginBottom: 12,
  },
  quickActionButton: {
    borderRadius: 8,
    marginBottom: 8,
  },
  quickActionButtonContent: {
    paddingVertical: 8,
  },
  networkStatus: {
    alignItems: 'center',
    marginTop: 'auto',
    marginBottom: 80,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusDotOnline: {
    backgroundColor: '#22c55e',
  },
  statusDotOffline: {
    backgroundColor: '#ef4444',
  },
  statusText: {
    color: '#6b7280',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
});
