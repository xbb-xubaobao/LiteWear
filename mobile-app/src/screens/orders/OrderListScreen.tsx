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
  TextInput,
  Portal,
  Modal,
  Chip,
  Card,
  Divider,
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
import LGIcon from '@/components/LGIcon';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

export default function OrderListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<OrdersStackParamList>>();
  const { db, isReady: dbReady } = useDatabase();

  const [startDate, setStartDate] = useState(getTodayDateString());
  const [endDate, setEndDate] = useState(getTodayDateString());
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempStartDate, setTempStartDate] = useState(getTodayDateString());
  const [tempEndDate, setTempEndDate] = useState(getTodayDateString());
  const [totalSales, setTotalSales] = useState(0);

  const loadOrders = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);

    try {
      const currentPage = reset ? 1 : page;

      const onlineResult = await getOrders({
        start_date: startDate,
        end_date: endDate,
        page: currentPage,
        size: 20,
      });

      const onlineOrders: Order[] = onlineResult.items || [];

      const onlineTotal = onlineOrders.reduce((sum, o) => sum + (o.final_amount || 0), 0);
      if (reset) setTotalSales(onlineTotal);

      let offlineOrders: Order[] = [];
      if (dbReady && db) {
        const rawOffline = await getAllOfflineOrders(db);
        offlineOrders = rawOffline
          .map((o) => parseOfflineOrder(o))
          .filter((o) => {
            if (o.created_timestamp) {
              const orderDate = new Date(o.created_timestamp);
              const dateStr = orderDate.toISOString().split('T')[0];
              return dateStr >= startDate && dateStr <= endDate;
            }
            return false;
          });
        if (reset) {
          const offlineTotal = offlineOrders.reduce((sum, o) => sum + (o.final_amount || 0), 0);
          setTotalSales(onlineTotal + offlineTotal);
        }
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
  }, [startDate, endDate, page, loading, db, dbReady]);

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
  }, [startDate, endDate]);

  const handleApplyDateRange = () => {
    setStartDate(tempStartDate);
    setEndDate(tempEndDate);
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
      <View style={styles.emptyIconCircle}>
        <Text style={styles.emptyIconText}>*</Text>
      </View>
      <Text style={styles.emptyText}>暂无订单</Text>
      <Text style={styles.emptySubtext}>
        {startDate === endDate ? `${startDate} 没有订单` : `${startDate} ~ ${endDate} 没有订单`}
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (loading && !refreshing) {
      return <ActivityIndicator style={styles.footerLoader} color={LGColors.primary} />;
    }
    if (hasMore && orders.length > 0) {
      return (
        <Button
          mode="text"
          onPress={handleLoadMore}
          style={styles.loadMoreBtn}
          loading={loading}
          textColor={LGColors.secondary}
        >
          加载更多
        </Button>
      );
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="订单列表" titleStyle={styles.headerTitle} />
      </Appbar.Header>

      <Card mode="elevated" style={styles.filterCard}>
        <View style={styles.filterHighlightLine} />
        <Card.Content style={styles.filterContent}>
          <View style={styles.dateRow}>
            <View style={styles.dateInputWrapper}>
              <Text style={styles.dateLabel}>开始日期</Text>
              <TextInput
                mode="outlined"
                value={startDate}
                editable={false}
                onPressIn={() => {
                  setTempStartDate(startDate);
                  setTempEndDate(endDate);
                  setShowDatePicker(true);
                }}
                right={<TextInput.Icon icon={() => <LGIcon name="calendar" size={22} color={LGColors.primary} />} onPress={() => {
                  setTempStartDate(startDate);
                  setTempEndDate(endDate);
                  setShowDatePicker(true);
                }} />}
                style={styles.dateInput}
                outlineColor={LGColors.borderSubtle}
                activeOutlineColor={LGColors.primary}
                textColor={LGColors.textPrimary}
              />
            </View>
            <Text style={styles.dateSeparator}>~</Text>
            <View style={styles.dateInputWrapper}>
              <Text style={styles.dateLabel}>结束日期</Text>
              <TextInput
                mode="outlined"
                value={endDate}
                editable={false}
                onPressIn={() => {
                  setTempStartDate(startDate);
                  setTempEndDate(endDate);
                  setShowDatePicker(true);
                }}
                right={<TextInput.Icon icon={() => <LGIcon name="calendar" size={22} color={LGColors.primary} />} onPress={() => {
                  setTempStartDate(startDate);
                  setTempEndDate(endDate);
                  setShowDatePicker(true);
                }} />}
                style={styles.dateInput}
                outlineColor={LGColors.borderSubtle}
                activeOutlineColor={LGColors.primary}
                textColor={LGColors.textPrimary}
              />
            </View>
          </View>
          <Button
            mode="contained"
            onPress={() => loadOrders(true)}
            icon="magnify"
            style={styles.queryBtn}
            loading={loading}
            buttonColor={LGColors.primary}
            textColor="#FFFFFF"
          >
            查询
          </Button>
        </Card.Content>
      </Card>

      {orders.length > 0 && (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>共 {orders.length} 笔订单</Text>
          <Chip mode="flat" compact style={styles.totalChip} textStyle={{ color: LGColors.secondary }}>
            合计 {totalSales.toFixed(2)} 元
          </Chip>
        </View>
      )}

      {loading && orders.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={LGColors.primary} />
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
              colors={[LGColors.primary]}
              tintColor={LGColors.primary}
            />
          }
        />
      )}

      <Portal>
        <Modal
          visible={showDatePicker}
          onDismiss={() => setShowDatePicker(false)}
          contentContainerStyle={styles.modalContainer}
        >
          <Text style={styles.modalTitle}>选择日期范围</Text>
          <View style={styles.modalDateSection}>
            <Text style={styles.modalDateLabel}>开始日期</Text>
            <View style={styles.modalDateButtons}>
              {[0, 7, 30].map((days) => {
                const d = new Date();
                d.setDate(d.getDate() - days);
                const dateStr = d.toISOString().split('T')[0];
                return (
                  <Chip
                    key={days}
                    selected={tempStartDate === dateStr}
                    onPress={() => setTempStartDate(dateStr)}
                    style={styles.modalChip}
                    selectedColor={LGColors.primary}
                  >
                    {days === 0 ? '今天' : `${days}天前`}
                  </Chip>
                );
              })}
            </View>
          </View>
          <View style={styles.modalDateSection}>
            <Text style={styles.modalDateLabel}>结束日期</Text>
            <View style={styles.modalDateButtons}>
              {[0, 1, 7].map((days) => {
                const d = new Date();
                d.setDate(d.getDate() - days);
                const dateStr = d.toISOString().split('T')[0];
                return (
                  <Chip
                    key={days}
                    selected={tempEndDate === dateStr}
                    onPress={() => setTempEndDate(dateStr)}
                    style={styles.modalChip}
                    selectedColor={LGColors.primary}
                  >
                    {days === 0 ? '今天' : days === 1 ? '昨天' : '7天前'}
                  </Chip>
                );
              })}
            </View>
          </View>
          <Divider style={styles.modalDivider} />
          <View style={styles.modalActions}>
            <Button mode="outlined" onPress={() => setShowDatePicker(false)} style={styles.modalBtn} textColor={LGColors.textMuted}>
              取消
            </Button>
            <Button mode="contained" onPress={handleApplyDateRange} style={styles.modalBtn} buttonColor={LGColors.primary} textColor="#FFFFFF">
              确定
            </Button>
          </View>
        </Modal>
      </Portal>
    </View>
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
    borderBottomColor: LGColors.glassBorder,
    elevation: 0,
  },
  headerTitle: {
    color: LGColors.textPrimary,
    fontWeight: '700',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  filterCard: {
    margin: 12,
    marginBottom: 0,
    backgroundColor: LGColors.bgCardSolid,
    borderColor: LGColors.borderSubtle,
    borderWidth: 1,
    borderRadius: LGRadius.lg,
    ...LGShadows.card,
  },
  filterHighlightLine: {
    height: 1,
    backgroundColor: LGColors.glassHighlight,
    borderTopLeftRadius: LGRadius.lg,
    borderTopRightRadius: LGRadius.lg,
  },
  filterContent: {
    paddingVertical: 8,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  dateInputWrapper: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: LGColors.primary,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  dateInput: {
    backgroundColor: LGColors.bgInput,
  },
  dateSeparator: {
    fontSize: 18,
    color: LGColors.textMuted,
    paddingBottom: 8,
    fontWeight: '600',
  },
  queryBtn: {
    marginTop: 12,
    borderRadius: LGRadius.pill,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  summaryText: {
    fontSize: 13,
    color: LGColors.textMuted,
    fontWeight: '600',
  },
  totalChip: {
    backgroundColor: LGColors.iridescentBlue,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: LGColors.textMuted,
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
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: LGColors.chipPrimary,
    borderWidth: 2,
    borderColor: LGColors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyIconText: { fontSize: 28, color: LGColors.primary, fontWeight: '900' },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.textPrimary,
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 13,
    color: LGColors.textMuted,
  },
  footerLoader: {
    paddingVertical: 16,
  },
  loadMoreBtn: {
    marginVertical: 8,
  },
  modalContainer: {
    backgroundColor: LGColors.bgCardSolid,
    padding: 20,
    margin: 20,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 16,
    textAlign: 'center',
    color: LGColors.textPrimary,
    letterSpacing: 0.5,
  },
  modalDateSection: {
    marginBottom: 12,
  },
  modalDateLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 8,
    color: LGColors.secondary,
    textTransform: 'uppercase',
  },
  modalDateButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  modalChip: {
    marginBottom: 4,
  },
  modalDivider: {
    marginVertical: 12,
    backgroundColor: LGColors.borderSubtle,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalBtn: {
    minWidth: 80,
    borderRadius: LGRadius.pill,
    borderColor: LGColors.border,
  },
});
