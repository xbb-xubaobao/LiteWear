import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
} from 'react-native';
import {
  Appbar,
  Text,
  Card,
  Divider,
  Chip,
  ActivityIndicator,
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
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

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
      try {
        const data = await getOrderDetail(orderId);
        setOrder(data);
        setLoading(false);
        return;
      } catch (apiError) {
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
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={() => navigation.goBack()} color={LGColors.textPrimary} />
          <Appbar.Content title="订单详情" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={LGColors.primary} />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={() => navigation.goBack()} color={LGColors.textPrimary} />
          <Appbar.Content title="订单详情" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.errorContainer}>
          <View style={styles.errorCircle}>
            <Text style={styles.errorIconText}>!</Text>
          </View>
          <Text style={styles.errorText}>{error || '订单不存在'}</Text>
        </View>
      </View>
    );
  }

  const paymentStatusColor =
    order.payment_status === '已确认' || order.payment_status === 'completed'
      ? LGColors.success
      : order.payment_status === 'pending'
        ? LGColors.warning
        : LGColors.textMuted;

  const itemsSubtotal = order.items?.reduce(
    (sum, item) => sum + item.subtotal,
    0
  ) || 0;

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => navigation.goBack()} color={LGColors.textPrimary} />
        <Appbar.Content
          title={order.order_no || '订单详情'}
          subtitle={order.created_at ? formatDateTime(order.created_at) : undefined}
          titleStyle={styles.headerTitle}
          subtitleStyle={styles.headerSubtitle}
        />
      </Appbar.Header>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardAccent, { backgroundColor: LGColors.primary }]} />
            <Text style={styles.sectionTitle}>订单信息</Text>
          </View>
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
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardAccent, { backgroundColor: LGColors.secondary }]} />
            <Text style={styles.sectionTitle}>
              商品明细 ({order.items?.length || 0} 件)
            </Text>
          </View>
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
                    {item.barcode}
                  </Text>
                  {(item.style_no || item.size || item.color) && (
                    <View style={styles.itemChips}>
                      {[item.style_no, item.size, item.color].filter(Boolean).map((s, i) => (
                        <View key={i} style={styles.itemChip}>
                          <Text style={styles.itemChipText}>{s}</Text>
                        </View>
                      ))}
                    </View>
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
        </View>

        {order.adjustments && order.adjustments.length > 0 && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardAccent, { backgroundColor: LGColors.accent }]} />
              <Text style={styles.sectionTitle}>
                价格调整 ({order.adjustments.length} 条)
              </Text>
            </View>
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
                      textStyle={{ color: LGColors.accent, fontSize: 10, lineHeight: 14 }}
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
          </View>
        )}

        <View style={[styles.card, styles.summaryCard]}>
          <View style={styles.summaryHighlight} />
          <View style={styles.cardHeader}>
            <View style={[styles.cardAccent, { backgroundColor: LGColors.secondary }]} />
            <Text style={styles.sectionTitle}>订单合计</Text>
          </View>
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
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: LGColors.bgBase,
  },
  header: {
    backgroundColor: LGColors.bgCard,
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
  headerSubtitle: {
    color: LGColors.textMuted,
    fontSize: 12,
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
    color: LGColors.textMuted,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: LGColors.iridescentPink,
    borderWidth: 2,
    borderColor: LGColors.error,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  errorIconText: { fontSize: 28, color: LGColors.error, fontWeight: '900' },
  errorText: {
    fontSize: 16,
    color: LGColors.error,
    textAlign: 'center',
    fontWeight: '600',
  },
  card: {
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    padding: 16,
    marginBottom: 12,
    ...LGShadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardAccent: {
    width: 4,
    height: 18,
    borderRadius: 2,
    marginRight: 10,
  },
  summaryCard: {
    borderColor: LGColors.glassBorder,
  },
  summaryHighlight: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: LGColors.glassHighlight,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: LGColors.textPrimary,
  },
  divider: {
    marginBottom: 12,
    backgroundColor: LGColors.borderSubtle,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  infoLabel: {
    fontSize: 14,
    color: LGColors.textMuted,
  },
  infoValue: {
    fontSize: 14,
    color: LGColors.textPrimary,
    fontWeight: '600',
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
    fontWeight: '700',
    color: LGColors.textPrimary,
    marginBottom: 2,
  },
  itemBarcode: {
    fontSize: 12,
    color: LGColors.textMuted,
    marginBottom: 4,
  },
  itemChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  itemChip: {
    backgroundColor: LGColors.iridescentBlue,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: LGRadius.pill,
  },
  itemChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: LGColors.secondary,
    letterSpacing: 0.5,
  },
  itemPricing: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  itemQuantity: {
    fontSize: 12,
    color: LGColors.primary,
    fontWeight: '700',
    marginBottom: 2,
  },
  itemPrice: {
    fontSize: 12,
    color: LGColors.textMuted,
    marginBottom: 2,
  },
  itemSubtotal: {
    fontSize: 14,
    fontWeight: '700',
    color: LGColors.textPrimary,
  },
  itemDivider: {
    marginVertical: 4,
    backgroundColor: LGColors.borderSubtle,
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
    borderColor: LGColors.accent,
  },
  adjustmentReason: {
    fontSize: 12,
    color: LGColors.textMuted,
  },
  adjustmentPricing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adjustmentOriginal: {
    fontSize: 13,
    color: LGColors.textMuted,
    textDecorationLine: 'line-through',
  },
  adjustmentArrow: {
    fontSize: 14,
    color: LGColors.textMuted,
  },
  adjustmentNew: {
    fontSize: 14,
    fontWeight: '700',
    color: LGColors.success,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  summaryLabel: {
    fontSize: 14,
    color: LGColors.textMuted,
  },
  summaryValue: {
    fontSize: 14,
    color: LGColors.textPrimary,
    fontWeight: '600',
  },
  discountValue: {
    color: LGColors.error,
  },
  summaryDivider: {
    marginVertical: 8,
    backgroundColor: LGColors.borderSubtle,
  },
  finalLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: LGColors.textPrimary,
    letterSpacing: 0.5,
  },
  finalValue: {
    fontSize: 24,
    fontWeight: '800',
    color: LGColors.primary,
  },
});
