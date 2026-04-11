import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, Chip } from 'react-native-paper';
import type { Order } from '@/types/order';
import { formatCurrency, formatDateTime, formatTimestamp } from '@/utils/format';
import TouchableGlass from '@/components/TouchableGlass';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

interface OrderCardProps {
  order: Order;
  onPress: () => void;
}

export default function OrderCard({ order, onPress }: OrderCardProps) {
  const isOffline = !!order.local_id && !order.id;
  const displayOrderNo = order.order_no || order.local_id || '-';
  const distinctItems = order.item_count || order.items?.length || 0;
  const totalQuantity = order.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || distinctItems;

  const dateDisplay = order.created_at
    ? formatDateTime(order.created_at)
    : order.created_timestamp
      ? formatTimestamp(order.created_timestamp)
      : '-';

  const paymentStatusColor =
    order.payment_status === '已确认' || order.payment_status === 'completed'
      ? LGColors.success
      : order.payment_status === 'pending'
        ? LGColors.warning
        : LGColors.textMuted;

  return (
    <TouchableGlass onPress={onPress} style={styles.cardOuter}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text numberOfLines={1} style={styles.orderNo}>{displayOrderNo}</Text>
          <View style={styles.badgeRow}>
            {isOffline && (
              <View style={styles.syncBadge}>
                <View
                  style={[
                    styles.syncDot,
                    { backgroundColor: order.synced === 1 ? LGColors.success : LGColors.warning },
                  ]}
                />
                <Text style={styles.syncText}>
                  {order.synced === 1 ? '已同步' : '待同步'}
                </Text>
              </View>
            )}
            <View style={[styles.statusChip, { borderColor: paymentStatusColor }]}>
              <Text style={[styles.statusText, { color: paymentStatusColor }]}>
                {order.payment_status || '未知'}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoText}>{dateDisplay}</Text>
          <Text style={styles.infoText}>{distinctItems} 款 {totalQuantity} 件</Text>
        </View>

        <View style={styles.amountRow}>
          <Text style={styles.amountLabel}>实收金额</Text>
          <Text style={styles.amountValue}>{formatCurrency(order.final_amount)}</Text>
        </View>
      </View>
    </TouchableGlass>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    marginHorizontal: 16,
    marginVertical: 4,
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    ...LGShadows.card,
    overflow: 'hidden',
  },
  card: { padding: 14 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNo: {
    fontSize: 16, fontWeight: '800',
    color: LGColors.textPrimary,
    flex: 1, marginRight: 8, letterSpacing: -0.2,
  },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  syncBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  syncDot: { width: 8, height: 8, borderRadius: 4 },
  syncText: { fontSize: 11, color: LGColors.textMuted, fontWeight: '600' },
  statusChip: {
    height: 22, justifyContent: 'center',
    borderWidth: 1, borderRadius: LGRadius.pill, paddingHorizontal: 8,
  },
  statusText: { fontSize: 10, fontWeight: '700', letterSpacing: 0.4 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  infoText: { fontSize: 13, color: LGColors.textMuted },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  amountLabel: { fontSize: 13, color: LGColors.textMuted },
  amountValue: { fontSize: 20, fontWeight: '800', color: LGColors.primary, letterSpacing: -0.3 },
});
