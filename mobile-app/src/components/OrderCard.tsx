import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, Badge, Chip } from 'react-native-paper';
import type { Order } from '@/types/order';
import { formatCurrency, formatDateTime, formatTimestamp } from '@/utils/format';

interface OrderCardProps {
  order: Order;
  onPress: () => void;
}

export default function OrderCard({ order, onPress }: OrderCardProps) {
  const isOffline = !!order.local_id && !order.id;
  const displayOrderNo = order.order_no || order.local_id || '-';
  // For online orders: use item_count from API; for offline: calculate from items
  const distinctItems = order.item_count || order.items?.length || 0;
  // totalQuantity: if items available, sum quantities; otherwise show item_count as fallback
  const totalQuantity = order.items?.reduce((sum, item) => sum + (item.quantity || 0), 0) || distinctItems;

  const dateDisplay = order.created_at
    ? formatDateTime(order.created_at)
    : order.created_timestamp
      ? formatTimestamp(order.created_timestamp)
      : '-';

  const paymentStatusColor =
    order.payment_status === '已确认' || order.payment_status === 'completed'
      ? '#4CAF50'
      : order.payment_status === 'pending'
        ? '#FF9800'
        : '#9E9E9E';

  return (
    <Card mode="elevated" style={styles.card} onPress={onPress}>
      <Card.Content>
        <View style={styles.header}>
          <Text numberOfLines={1} style={styles.orderNo}>
            {displayOrderNo}
          </Text>
          <View style={styles.badgeRow}>
            {isOffline && (
              <View style={styles.syncBadge}>
                <View
                  style={[
                    styles.syncDot,
                    { backgroundColor: order.synced === 1 ? '#4CAF50' : '#FF9800' },
                  ]}
                />
                <Text style={styles.syncText}>
                  {order.synced === 1 ? '已同步' : '待同步'}
                </Text>
              </View>
            )}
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

        <View style={styles.infoRow}>
          <Text style={styles.infoText}>{dateDisplay}</Text>
          <Text style={styles.infoText}>{distinctItems} 款 {totalQuantity} 件</Text>
        </View>

        <View style={styles.amountRow}>
          <Text style={styles.amountLabel}>实收金额</Text>
          <Text style={styles.amountValue}>
            {formatCurrency(order.final_amount)}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginVertical: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderNo: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  syncText: {
    fontSize: 11,
    color: '#666',
  },
  statusChip: {
    height: 24,
  },
  statusText: {
    fontSize: 11,
    lineHeight: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#666',
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountLabel: {
    fontSize: 13,
    color: '#999',
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1976D2',
  },
});
