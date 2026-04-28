import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import type { Order } from '@/types/order';
import { formatCurrency, formatDateTime, formatTimestamp } from '@/utils/format';
import TouchableGlass from '@/components/TouchableGlass';
import LGIcon from '@/components/LGIcon';
import { LGColors, LGRadius, LGShadows, LGSpacing } from '@/theme/liquidGlass';

interface OrderCardProps {
  order: Order;
  onPress: () => void;
}

interface PaymentStatusConfig {
  color: string;
  label: string;
  bg: string;
}

function getPaymentStatusConfig(status: string | undefined): PaymentStatusConfig {
  const statusMap: Record<string, { color: string; label: string; bg: string }> = {
    '已确认': { color: LGColors.success, label: '已确认', bg: LGColors.successLight },
    completed: { color: LGColors.success, label: '已完成', bg: LGColors.successLight },
    pending: { color: LGColors.warning, label: '待支付', bg: LGColors.warningLight },
  };
  const config = statusMap[status || ''];
  return config || { color: LGColors.textMuted, label: status || '未知', bg: LGColors.bgSurface };
}

interface DetailItem {
  icon: string;
  label: string;
  value: string;
}

export default function OrderCard({ order, onPress }: OrderCardProps) {
  const isOfflineOrder = !!order.local_id && !order.id;

  const displayOrderNo = order.order_no || order.local_id || '-';

  const skuCount = order.item_count || order.items?.length || 0;

  const totalQuantity = useMemo(() => {
    if (!order.items?.length) return skuCount;
    return order.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
  }, [order.items, skuCount]);

  const formattedDate = useMemo(() => {
    if (order.created_at) return formatDateTime(order.created_at);
    if (order.created_timestamp) return formatTimestamp(order.created_timestamp);
    return '-';
  }, [order.created_at, order.created_timestamp]);

  const paymentStatus = getPaymentStatusConfig(order.payment_status);

  const syncStatus = useMemo(() => {
    if (!isOfflineOrder) return null;
    const isSynced = order.synced === 1;
    return {
      dotColor: isSynced ? LGColors.success : LGColors.warning,
      label: isSynced ? '已同步' : '待同步',
      icon: isSynced ? 'cloud-done' : 'cloud-pending',
    };
  }, [isOfflineOrder, order.synced]);

  const hasDiscount = order.discount_amount > 0;

  const detailItems = useMemo<DetailItem[]>(() => {
    const items: DetailItem[] = [];
    items.push({ icon: 'person', label: '客户', value: order.customer_name || '-' });
    if (order.contact_phone) {
      items.push({ icon: 'phone', label: '电话', value: order.contact_phone });
    }
    if (order.express_no) {
      items.push({ icon: 'package', label: '快递', value: order.express_no });
    }
    items.push({ icon: 'information', label: '备注', value: order.remarks || '-' });
    return items;
  }, [order.customer_name, order.contact_phone, order.express_no, order.remarks]);

  return (
    <TouchableGlass onPress={onPress} style={styles.cardOuter}>
      <View style={styles.card}>
        <View style={styles.headerSection}>
          <View style={styles.orderInfo}>
            <View style={styles.orderNoRow}>
              <LGIcon name="receipt" size={20} color={LGColors.primary} />
              <Text style={styles.orderNo} numberOfLines={1}>{displayOrderNo}</Text>
            </View>
            <View style={styles.metaRow}>
              <LGIcon name="calendar" size={16} color={LGColors.textMuted} />
              <Text style={styles.dateText}>{formattedDate}</Text>
              <View style={styles.dotDivider} />
              <Text style={[styles.countText, { color: LGColors.success }]}>{skuCount} 款</Text>
              <View style={styles.dotDivider} />
              <Text style={[styles.countText, { color: LGColors.success }]}>{totalQuantity} 件</Text>
            </View>
          </View>

          <View style={styles.statusSection}>
            {syncStatus && (
              <View style={styles.syncBadge}>
                <LGIcon name={syncStatus.icon} size={12} color={syncStatus.dotColor} />
                <Text style={[styles.syncText, { color: syncStatus.dotColor }]}>{syncStatus.label}</Text>
              </View>
            )}
            <View style={[styles.statusChip, { backgroundColor: paymentStatus.bg }]}>
              <Text style={[styles.statusText, { color: paymentStatus.color }]}>{paymentStatus.label}</Text>
            </View>
          </View>
        </View>

        {detailItems.length > 0 && (
          <View style={styles.detailSection}>
            {detailItems.map((item, index) => (
              <View key={`${item.label}-${index}`} style={styles.detailRow}>
                <LGIcon name={item.icon} size={13} color={LGColors.textMuted} />
                <Text style={styles.detailLabel}>{item.label}</Text>
                <Text style={styles.detailValue} numberOfLines={item.label === '备注' ? 2 : 1}>
                  {item.value}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.amountSection}>
          <View style={styles.amountLeft}>
            {hasDiscount && (
              <View style={styles.amountLabels}>
                <LGIcon name="wallet" size={16} color={LGColors.textSecondary} />
                <Text style={styles.amountLabel}>原价</Text>
              </View>
            )}
            <View style={styles.amountLabels}>
              <LGIcon name="wallet" size={16} color={LGColors.textSecondary} />
              <Text style={styles.amountLabel}>实收</Text>
            </View>
          </View>
          <View style={styles.amountRight}>
            {hasDiscount && (
              <Text style={styles.originalAmount}>{formatCurrency(order.total_amount)}</Text>
            )}
            <Text style={[styles.finalAmount, hasDiscount && styles.finalAmountDiscounted]}>
              {formatCurrency(order.final_amount)}
            </Text>
          </View>
        </View>

</View>
    </TouchableGlass>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    marginHorizontal: LGSpacing.lg,
    backgroundColor: LGColors.bgCard,
    marginBottom: LGSpacing.lg,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    ...LGShadows.card,
    overflow: 'hidden',
  },
  card: {
    padding: LGSpacing.lg,
    paddingTop: LGSpacing.md,
    paddingBottom: 10,
  },
  headerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: LGSpacing.sm,
  },
  orderInfo: {
    flex: 1,
    marginRight: LGSpacing.md,
  },
  orderNoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: LGSpacing.xs,
    marginBottom: LGSpacing.xs,
  },
  orderNo: {
    fontSize: 18,
    fontWeight: '800',
    color: LGColors.textPrimary,
    letterSpacing: -0.2,
    marginStart: LGSpacing.xs,
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: LGSpacing.xs,
  },
  dateText: {
    fontSize: 14,
    color: LGColors.textMuted,
    fontWeight: '500',
    marginStart: LGSpacing.xs,
  },
  dotDivider: {
    width: 3,
    height: 3,
    marginTop: 3,
    borderRadius: 80,
    backgroundColor: LGColors.textMuted,
    marginHorizontal: LGSpacing.xs,
  },
  countText: {
    fontSize: 14,
    color: LGColors.textMuted,
    fontWeight: '800',
  },
  statusSection: {
    alignItems: 'flex-end',
    gap: LGSpacing.xs,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: LGSpacing.sm,
    paddingVertical: 3,
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.bgSurface,
  },
  syncText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusChip: {
    paddingHorizontal: LGSpacing.md,
    paddingVertical: 5,
    borderRadius: LGRadius.pill,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  detailSection: {
    backgroundColor: LGColors.bgSurface,
    borderRadius: LGRadius.md,
    padding: LGSpacing.sm,
    paddingStart: LGSpacing.md,
    paddingEnd: LGSpacing.md,
    gap: LGSpacing.xs,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: LGSpacing.sm,
  },
  detailIconWrapper: {
    width: 20,
    height: 20,
    borderRadius: LGRadius.sm,
    backgroundColor: LGColors.bgCardSolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: LGColors.textMuted,
    fontWeight: '600',
    width: 30,
  },
  detailValue: {
    fontSize: 13,
    color: LGColors.textPrimary,
    flex: 1,
    fontWeight: '600',
  },
  amountSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: LGSpacing.md,
  },
  amountLeft: {
    alignItems: 'flex-start',
    gap: LGSpacing.xs,
  },
  amountLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: LGSpacing.xs,
  },
  amountLabel: {
    fontSize: 13,
    color: LGColors.textSecondary,
    fontWeight: '600',
  },
  amountRight: {
    alignItems: 'flex-end',
  },
  originalAmount: {
    fontSize: 14,
    color: LGColors.textMuted,
    textDecorationLine: 'line-through',
    fontWeight: '500',
    marginBlock: -3,
  },
  finalAmount: {
    fontSize: 26,
    fontWeight: '900',
    color: LGColors.primary,
    letterSpacing: -0.5,
  },
  finalAmountDiscounted: {
    color: LGColors.success,
  },
});
