import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import {
  Appbar,
  Text,
  Card,
  Divider,
  List,
  Chip,
  ActivityIndicator,
  Surface,
} from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { OrdersStackParamList } from '@/navigation/types';
import { getOrderDetail } from '@/api/sales';
import { useDatabase } from '@/db/provider';
import { getAllOfflineOrders, parseOfflineOrder } from '@/db/queries';
import { formatCurrency, formatDateTime } from '@/utils/format';
import type { Order, OrderItem, PriceAdjustment } from '@/types/order';

type OrderDetailRouteProp = RouteProp<OrdersStackParamList, 'OrderDetail'>;

export default function OrderDetailScreen() {
  const route = useRoute<OrderDetailRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<OrdersStackParamList>>();
  const { orderId } = route.params;
  const { db, isReady: dbReady } = useDatabase();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadOrderDetail();
  }, [orderId]);

  const loadOrderDetail = async () => {
    setLoading(true);
    setError(null);

    try {
      // Try fetching from API first
      try {
        const data = await getOrderDetail(orderId);
        setOrder(data);
        setLoading(false);
        return;
      } catch (apiError) {
        // If API fails, try offline database
        if (dbReady && db) {
          const offlineOrders = await getAllOfflineOrders(db);
          const matched = offlineOrders.find(
            (o) => o.order_no && parseInt(o.order_no.replace(/\D/g, ''), 10) === orderId
          );
          if (matched) {
            setOrder(parseOfflineOrder(matched));
            setLoading(false);
            return;
          }
        }
        throw apiError;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载订单详情失败');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Appbar.Header elevated>
          <Appbar.BackAction onPress={() => navigation.goBack()} />
          <Appbar.Content title="订单详情" />
        </Appbar.Header>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.container}>
        <Appbar.Header elevated>
          <Appbar.BackAction onPress={() => navigation.goBack()} />
          <Appbar.Content title="订单详情" />
        </Appbar.Header>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorText}>{error || '订单不存在'}</Text>
        </View>
      </View>
    );
  }

  const paymentStatusColor =
    order.payment_status === '已确认' || order.payment_status === 'completed'
      ? '#4CAF50'
      : order.payment_status === 'pending'
        ? '#FF9800'
        : '#9E9E9E';

  const itemsSubtotal = order.items?.reduce(
    (sum, item) => sum + item.subtotal,
    0
  ) || 0;

  return (
    <View style={styles.container}>
      <Appbar.Header elevated>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content
          title={order.order_no || '订单详情'}
          subtitle={order.created_at ? formatDateTime(order.created_at) : undefined}
        />
      </Appbar.Header>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Order Info Card */}
        <Card mode="elevated" style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>订单信息</Text>
            <Divider style={styles.divider} />

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>订单号</Text>
              <Text style={styles.infoValue}>{order.order_no || '-'}</Text>
            </View>

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>下单时间</Text>
              <Text style={styles.infoValue}>
                {order.created_at ? formatDateTime(order.created_at) : '-'}
              </Text>
            </View>

            {order.created_by && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>创建人</Text>
                <Text style={styles.infoValue}>{order.created_by}</Text>
              </View>
            )}

            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>支付状态</Text>
              <Chip
                mode="outlined"
                compact
                textStyle={[styles.statusText, { color: paymentStatusColor }]}
                style={[styles.statusChip, { borderColor: paymentStatusColor }]}
              >
                {order.payment_status || '未知'}
              </Chip>
            </View>
          </Card.Content>
        </Card>

        {/* Order Items Card */}
        <Card mode="elevated" style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>
              商品明细 ({order.items?.length || 0} 件)
            </Text>
            <Divider style={styles.divider} />

            {order.items?.map((item, index) => (
              <React.Fragment key={item.id || index}>
                {index > 0 && <Divider style={styles.itemDivider} />}
                <View style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={1}>
                      {item.product_name || item.barcode}
                    </Text>
                    <Text style={styles.itemBarcode} numberOfLines={1}>
                      条码: {item.barcode}
                    </Text>
                    {(item.style_no || item.size || item.color) && (
                      <Text style={styles.itemSpecs}>
                        {[item.style_no, item.size, item.color].filter(Boolean).join(' / ')}
                      </Text>
                    )}
                  </View>
                  <View style={styles.itemPricing}>
                    <Text style={styles.itemQuantity}>x{item.quantity}</Text>
                    <Text style={styles.itemPrice}>
                      {formatCurrency(item.unit_price)}
                    </Text>
                    <Text style={styles.itemSubtotal}>
                      {formatCurrency(item.subtotal)}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </Card.Content>
        </Card>

        {/* Price Adjustments Card */}
        {order.adjustments && order.adjustments.length > 0 && (
          <Card mode="elevated" style={styles.card}>
            <Card.Content>
              <Text style={styles.sectionTitle}>
                价格调整 ({order.adjustments.length} 条)
              </Text>
              <Divider style={styles.divider} />

              {order.adjustments.map((adj, index) => (
                <React.Fragment key={adj.id || index}>
                  {index > 0 && <Divider style={styles.itemDivider} />}
                  <View style={styles.adjustmentRow}>
                    <View style={styles.adjustmentInfo}>
                      <Chip
                        mode="outlined"
                        compact
                        style={styles.adjustmentTypeChip}
                      >
                        {adj.adjustment_type === 'single_item' ? '单品调价' : '整单优惠'}
                      </Chip>
                      {adj.reason && (
                        <Text style={styles.adjustmentReason} numberOfLines={1}>
                          {adj.reason}
                        </Text>
                      )}
                    </View>
                    <View style={styles.adjustmentPricing}>
                      <Text style={styles.adjustmentOriginal}>
                        {formatCurrency(adj.original_price)}
                      </Text>
                      <Text style={styles.adjustmentArrow}>→</Text>
                      <Text style={styles.adjustmentNew}>
                        {formatCurrency(adj.adjusted_price)}
                      </Text>
                    </View>
                  </View>
                </React.Fragment>
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Order Summary Card */}
        <Card mode="elevated" style={[styles.card, styles.summaryCard]}>
          <Card.Content>
            <Text style={styles.sectionTitle}>订单合计</Text>
            <Divider style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>商品合计</Text>
              <Text style={styles.summaryValue}>{formatCurrency(itemsSubtotal)}</Text>
            </View>

            {order.discount_amount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>优惠金额</Text>
                <Text style={[styles.summaryValue, styles.discountValue]}>
                  -{formatCurrency(order.discount_amount)}
                </Text>
              </View>
            )}

            <Divider style={styles.summaryDivider} />

            <View style={styles.summaryRow}>
              <Text style={styles.finalLabel}>实收金额</Text>
              <Text style={styles.finalValue}>
                {formatCurrency(order.final_amount)}
              </Text>
            </View>
          </Card.Content>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
  },
  card: {
    marginBottom: 12,
  },
  summaryCard: {
    backgroundColor: '#E3F2FD',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  divider: {
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  statusChip: {
    height: 24,
  },
  statusText: {
    fontSize: 11,
    lineHeight: 16,
  },
  itemRow: {
    flexDirection: 'row',
    paddingVertical: 8,
  },
  itemInfo: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 2,
  },
  itemBarcode: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  itemSpecs: {
    fontSize: 12,
    color: '#666',
  },
  itemPricing: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  itemQuantity: {
    fontSize: 12,
    color: '#1976D2',
    fontWeight: '600',
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 12,
    color: '#666',
    marginBottom: 2,
  },
  itemSubtotal: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  itemDivider: {
    marginVertical: 4,
  },
  adjustmentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  adjustmentInfo: {
    flex: 1,
    marginRight: 12,
  },
  adjustmentTypeChip: {
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  adjustmentReason: {
    fontSize: 12,
    color: '#666',
  },
  adjustmentPricing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adjustmentOriginal: {
    fontSize: 13,
    color: '#999',
    textDecorationLine: 'line-through',
  },
  adjustmentArrow: {
    fontSize: 14,
    color: '#999',
  },
  adjustmentNew: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4CAF50',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#666',
  },
  summaryValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  discountValue: {
    color: '#F44336',
  },
  summaryDivider: {
    marginVertical: 8,
  },
  finalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  finalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1976D2',
  },
});
