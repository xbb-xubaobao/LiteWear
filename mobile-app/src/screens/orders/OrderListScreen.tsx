import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Platform,
  RefreshControl,
} from 'react-native';
import {
  Appbar,
  Text,
  Button,
  ActivityIndicator,
  IconButton,
  TextInput,
  Portal,
  Modal,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { OrdersStackParamList } from '@/navigation/types';
import { getOrders } from '@/api/sales';
import { useDatabase } from '@/db/provider';
import { getAllOfflineOrders, parseOfflineOrder } from '@/db/queries';
import { getTodayDateString } from '@/utils/format';
import OrderCard from '@/components/OrderCard';
import type { Order } from '@/types/order';

export default function OrderListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<OrdersStackParamList>>();
  const { db, isReady: dbReady } = useDatabase();

  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const loadOrders = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);

    try {
      const currentPage = reset ? 1 : page;

      // Fetch online orders
      const onlineResult = await getOrders({
        date: selectedDate,
        page: currentPage,
        size: 20,
      });

      const onlineOrders: Order[] = onlineResult.items || [];

      // Fetch offline orders from SQLite
      let offlineOrders: Order[] = [];
      if (dbReady && db) {
        const rawOffline = await getAllOfflineOrders(db);
        offlineOrders = rawOffline
          .map((o) => parseOfflineOrder(o))
          .filter((o) => {
            // Filter by selected date using timestamp
            if (o.created_timestamp) {
              const orderDate = new Date(o.created_timestamp);
              const dateStr = orderDate.toISOString().split('T')[0];
              return dateStr === selectedDate;
            }
            return false;
          });
      }

      if (reset) {
        setOrders([...offlineOrders, ...onlineOrders]);
        setPage(1);
      } else {
        setOrders((prev) => [...prev, ...onlineOrders]);
      }

      setHasMore(currentPage < (onlineResult.pages || 1));
      if (!reset) {
        setPage(currentPage + 1);
      }
    } catch (error) {
      console.error('Failed to load orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate, page, loading, db, dbReady]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadOrders(true);
  }, [loadOrders]);

  const handleLoadMore = useCallback(() => {
    if (!loading && hasMore) {
      loadOrders(false);
    }
  }, [loading, hasMore, loadOrders]);

  React.useEffect(() => {
    loadOrders(true);
  }, [selectedDate]);

  const handleDateChange = (date: string) => {
    setSelectedDate(date);
    setShowDatePicker(false);
  };

  const handleOrderPress = (order: Order) => {
    const orderId = order.id || 0;
    if (orderId > 0) {
      navigation.navigate('OrderDetail', { orderId });
    }
  };

  const renderOrderItem = ({ item }: { item: Order }) => (
    <OrderCard order={item} onPress={() => handleOrderPress(item)} />
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyIcon}>📋</Text>
      <Text style={styles.emptyText}>暂无订单</Text>
      <Text style={styles.emptySubtext}>
        {selectedDate === getTodayDateString() ? '今天还没有订单记录' : `${selectedDate} 没有订单`}
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (loading && !refreshing) {
      return <ActivityIndicator style={styles.footerLoader} />;
    }
    if (hasMore && orders.length > 0) {
      return (
        <Button
          mode="text"
          onPress={handleLoadMore}
          style={styles.loadMoreBtn}
          loading={loading}
        >
          加载更多
        </Button>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <Appbar.Header elevated>
        <Appbar.Content title="订单列表" />
      </Appbar.Header>

      {/* Date filter row */}
      <View style={styles.dateFilterRow}>
        <TextInput
          mode="outlined"
          label="选择日期"
          value={selectedDate}
          editable={false}
          onPressIn={() => setShowDatePicker(true)}
          right={
            <TextInput.Icon
              icon="calendar"
              onPress={() => setShowDatePicker(true)}
            />
          }
          style={styles.dateInput}
        />
        <Button
          mode="contained"
          onPress={handleRefresh}
          icon="refresh"
          style={styles.refreshBtn}
          loading={refreshing}
        >
          刷新
        </Button>
      </View>

      {/* Order list */}
      {loading && orders.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item, index) =>
            item.id ? `online-${item.id}` : `offline-${item.local_id || index}`
          }
          renderItem={renderOrderItem}
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={['#1976D2']}
              tintColor="#1976D2"
            />
          }
        />
      )}

      {/* Simple date picker modal */}
      <Portal>
        <Modal
          visible={showDatePicker}
          onDismiss={() => setShowDatePicker(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text style={styles.modalTitle}>选择日期</Text>
          {Platform.OS === 'ios' ? (
            <View style={styles.iosPickerPlaceholder}>
              <Text style={styles.iosPickerText}>
                请使用系统日期选择器
              </Text>
              <Button
                mode="contained"
                onPress={() => {
                  const today = getTodayDateString();
                  handleDateChange(today);
                }}
              >
                今天
              </Button>
            </View>
          ) : (
            <View style={styles.androidPickerPlaceholder}>
              <Button
                mode="outlined"
                onPress={() => handleDateChange(getTodayDateString())}
                style={styles.dateOptionBtn}
              >
                今天
              </Button>
              <Button
                mode="outlined"
                onPress={() => {
                  const yesterday = new Date();
                  yesterday.setDate(yesterday.getDate() - 1);
                  handleDateChange(yesterday.toISOString().split('T')[0]);
                }}
                style={styles.dateOptionBtn}
              >
                昨天
              </Button>
              <Button
                mode="outlined"
                onPress={() => {
                  const weekAgo = new Date();
                  weekAgo.setDate(weekAgo.getDate() - 7);
                  handleDateChange(weekAgo.toISOString().split('T')[0]);
                }}
                style={styles.dateOptionBtn}
              >
                7天前
              </Button>
            </View>
          )}
          <Button
            mode="text"
            onPress={() => setShowDatePicker(false)}
            style={styles.modalCloseBtn}
          >
            取消
          </Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  dateFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    backgroundColor: '#FFF',
  },
  dateInput: {
    flex: 1,
    backgroundColor: '#FFF',
  },
  refreshBtn: {
    height: 56,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#999',
  },
  listContent: {
    paddingVertical: 8,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
    color: '#999',
  },
  footerLoader: {
    paddingVertical: 16,
  },
  loadMoreBtn: {
    marginVertical: 8,
  },
  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    margin: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
    textAlign: 'center',
  },
  iosPickerPlaceholder: {
    alignItems: 'center',
    gap: 12,
  },
  iosPickerText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  androidPickerPlaceholder: {
    gap: 8,
  },
  dateOptionBtn: {
    marginBottom: 4,
  },
  modalCloseBtn: {
    marginTop: 8,
  },
});
