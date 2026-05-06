import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Platform,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import {
  Appbar,
  Text,
  Button,
  ActivityIndicator,
  TextInput,
  Chip,
  Card,
} from 'react-native-paper';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { OrdersStackParamList } from '@/navigation/types';
import { getOrders } from '@/api/sales';
import { useDatabase } from '@/db/provider';
import { getAllOfflineOrders, parseOfflineOrder } from '@/db/queries';
import { getTodayDateString } from '@/utils/format';
import OrderCard from '@/components/OrderCard';
import type { Order } from '@/types/order';
import LGIcon from '@/components/LGIcon';
import DatePicker from '@/components/DatePicker';
import { LGColors, LGRadius, LGShadows, LGSpacing } from '@/theme/liquidGlass';

function getDateDaysAgo(days: number): string {
  const date = new Date();
  if (days >= 30) {
    date.setDate(1);
  } else {
    date.setDate(date.getDate() - days);
  }
  return date.toISOString().split('T')[0];
}

function getMonthStartDate(): string {
  const date = new Date();
  date.setDate(1);
  return date.toISOString().split('T')[0];
}

function getWeekStartDate(): string {
  const date = new Date();
  const day = date.getDay();
  const diff = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diff);
  return date.toISOString().split('T')[0];
}

function getYesterdayDate(): string {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
}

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
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [totalSales, setTotalSales] = useState(0);
  const [revenueCount, setRevenueCount] = useState(0);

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

      const isRevenueOrder = (o: Order) => {
        const paidOk = o.payment_status === 'paid' || o.payment_status === 'partial';
        const statusOk = o.order_status === 'confirmed' || o.order_status === 'shipped' || o.order_status === 'completed';
        return paidOk && statusOk;
      };

      const onlineRevenueOrders = onlineOrders.filter(isRevenueOrder);
      const onlineTotal = onlineRevenueOrders.reduce((sum, o) => sum + (o.final_amount || 0), 0);
      if (reset) {
        setTotalSales(onlineTotal);
        setRevenueCount(onlineRevenueOrders.length);
      }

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
          const offlineRevenueOrders = offlineOrders.filter(isRevenueOrder);
          const offlineTotal = offlineRevenueOrders.reduce((sum, o) => sum + (o.final_amount || 0), 0);
          setTotalSales(onlineTotal + offlineTotal);
          setRevenueCount(onlineRevenueOrders.length + offlineRevenueOrders.length);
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

  useFocusEffect(
    useCallback(() => {
      loadOrders(true);
    }, [startDate, endDate])
  );

  const handleStartDateChange = (date: string) => {
    setStartDate(date);
    setShowStartDatePicker(false);
  };

  const handleEndDateChange = (date: string) => {
    setEndDate(date);
    setShowEndDatePicker(false);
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
      <View style={styles.emptyIconWrap}>
        <LGIcon name="receipt" size={44} color={LGColors.primaryLight} />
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
        <Card.Content style={styles.filterContent}>
          <View style={styles.dateRangeContainer}>
            <View style={styles.dateInputWrapper}>
              <Text style={styles.dateLabel}>开始日期</Text>
              <TouchableOpacity
                onPress={() => setShowStartDatePicker(true)}
                activeOpacity={0.7}
                style={styles.dateInputTouchable}
              >
                <View style={styles.dateInputInner}>
                  <LGIcon name="calendar" size={18} color={LGColors.primary} />
                  <Text style={styles.dateInputText}>{startDate}</Text>
                </View>
              </TouchableOpacity>
            </View>
            <View style={styles.dateSeparatorWrapper}>
              <View style={styles.dateDash} />
            </View>
            <View style={styles.dateInputWrapper}>
              <Text style={styles.dateLabel}>结束日期</Text>
              <TouchableOpacity
                onPress={() => setShowEndDatePicker(true)}
                activeOpacity={0.7}
                style={styles.dateInputTouchable}
              >
                <View style={styles.dateInputInner}>
                  <LGIcon name="calendar" size={18} color={LGColors.primary} />
                  <Text style={styles.dateInputText}>{endDate}</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.quickDateRow}>
            <TouchableOpacity
              style={[styles.quickDateBtn, startDate === getYesterdayDate() && endDate === getYesterdayDate() && styles.quickDateBtnActive]}
              onPress={() => {
                const yesterday = getYesterdayDate();
                setStartDate(yesterday);
                setEndDate(yesterday);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateBtnText, startDate === getYesterdayDate() && endDate === getYesterdayDate() && styles.quickDateBtnTextActive]}>昨日</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickDateBtn, startDate === getTodayDateString() && endDate === getTodayDateString() && styles.quickDateBtnActive]}
              onPress={() => {
                const today = getTodayDateString();
                setStartDate(today);
                setEndDate(today);
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateBtnText, startDate === getTodayDateString() && endDate === getTodayDateString() && styles.quickDateBtnTextActive]}>今日</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickDateBtn, startDate === getDateDaysAgo(2) && endDate === getTodayDateString() && styles.quickDateBtnActive]}
              onPress={() => {
                setStartDate(getDateDaysAgo(2));
                setEndDate(getTodayDateString());
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateBtnText, startDate === getDateDaysAgo(2) && endDate === getTodayDateString() && styles.quickDateBtnTextActive]}>三天</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickDateBtn, startDate === getDateDaysAgo(6) && endDate === getTodayDateString() && styles.quickDateBtnActive]}
              onPress={() => {
                setStartDate(getDateDaysAgo(6));
                setEndDate(getTodayDateString());
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateBtnText, startDate === getDateDaysAgo(6) && endDate === getTodayDateString() && styles.quickDateBtnTextActive]}>七天</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickDateBtn, startDate === getWeekStartDate() && endDate === getTodayDateString() && styles.quickDateBtnActive]}
              onPress={() => {
                setStartDate(getWeekStartDate());
                setEndDate(getTodayDateString());
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateBtnText, startDate === getWeekStartDate() && endDate === getTodayDateString() && styles.quickDateBtnTextActive]}>本周</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickDateBtn, startDate === getMonthStartDate() && endDate === getTodayDateString() && styles.quickDateBtnActive]}
              onPress={() => {
                setStartDate(getMonthStartDate());
                setEndDate(getTodayDateString());
              }}
              activeOpacity={0.7}
            >
              <Text style={[styles.quickDateBtnText, startDate === getMonthStartDate() && endDate === getTodayDateString() && styles.quickDateBtnTextActive]}>本月</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.queryBtnWrapper}>
            <Button
              mode="contained"
              onPress={() => loadOrders(true)}
              icon="magnify"
              style={styles.queryBtn}
              loading={loading}
              buttonColor={LGColors.primary}
              textColor="#FFFFFF"
              labelStyle={{fontWeight: '700', marginStart: 18}}
              contentStyle={styles.queryBtnContent}
            >
              搜索订单
            </Button>
          </View>
        </Card.Content>
      </Card>

      {orders.length > 0 && (
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText}>共 {orders.length} 笔，收入 {revenueCount} 笔</Text>
          <Chip mode="flat" compact style={styles.totalChip} textStyle={{ color: LGColors.primary, lineHeight: 12 }}>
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

      <DatePicker
        visible={showStartDatePicker}
        value={startDate}
        onChange={handleStartDateChange}
        onClose={() => setShowStartDatePicker(false)}
        title="选择开始日期"
      />

      <DatePicker
        visible={showEndDatePicker}
        value={endDate}
        onChange={handleEndDateChange}
        onClose={() => setShowEndDatePicker(false)}
        title="选择结束日期"
      />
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
    borderColor: LGColors.border,
    borderWidth: 1,
    borderRadius: LGRadius.lg,
    overflow: 'hidden',
    ...LGShadows.card,
  },
  filterContent: {
    paddingTop: 8,
    paddingBottom: 12,
  },
  quickDateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginHorizontal: -10,
  },
  quickDateBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: LGRadius.sm,
    backgroundColor: LGColors.bgBase,
    borderWidth: 1,
    borderColor: LGColors.border,
    alignItems: 'center',
  },
  quickDateBtnActive: {
    backgroundColor: LGColors.chipPrimary,
    borderColor: LGColors.primary,
  },
  quickDateBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: LGColors.textSecondary,
  },
  quickDateBtnTextActive: {
    color: LGColors.primary,
    fontWeight: '700',
  },
  dateRangeContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
    marginBottom: 8,
  },
  dateInputWrapper: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: LGColors.textSecondary,
    marginBottom: 4,
    marginLeft: 10,
  },
  dateInputTouchable: {
    backgroundColor: LGColors.bgInput,
    borderRadius: LGRadius.md,
    borderWidth: 1,
    borderColor: LGColors.border,
    overflow: 'hidden',
  },
  dateInputInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  dateInputText: {
    fontSize: 16,
    fontWeight: '500',
    color: LGColors.textPrimary,
  },
  dateSeparatorWrapper: {
    paddingBottom: 10,
    alignItems: 'center',
  },
  dateDash: {
    width: 12,
    height: 2,
    backgroundColor: LGColors.borderStrong,
    borderRadius: 1,
  },
  queryBtnWrapper: {
    marginTop: 8,
  },
  queryBtn: {
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.primary,
  },
  queryBtnContent: {
    paddingVertical: 0,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  summaryText: {
    fontSize: 14,
    color: LGColors.textPrimary,
    fontWeight: '700',
  },
  totalChip: {
    backgroundColor: LGColors.chipPrimary,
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
    paddingVertical: 0,
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: LGSpacing.xl,
    paddingTop: 72,
    minHeight: 320,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: LGColors.bgCardSolid,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: LGSpacing.lg,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    ...LGShadows.subtle,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: '700',
    color: LGColors.textSecondary,
    marginBottom: LGSpacing.sm,
  },
  emptySubtext: {
    fontSize: 14,
    color: LGColors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },
  footerLoader: {
    paddingVertical: 16,
  },
  loadMoreBtn: {
    marginVertical: 8,
  },
});
