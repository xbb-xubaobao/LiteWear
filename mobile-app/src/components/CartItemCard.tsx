import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, IconButton, Button } from 'react-native-paper';
import { useCartStore } from '@/hooks/useCartStore';
import { formatCurrency } from '@/utils/format';
import type { CartItem as CartItemType } from '@/hooks/useCartStore';

interface CartItemCardProps {
  item: CartItemType;
  onRemove: (productId: number) => void;
  onQuantityChange: (productId: number, quantity: number) => void;
}

export default function CartItemCard({ item, onRemove, onQuantityChange }: CartItemCardProps) {
  const handleDecrease = () => {
    if (item.quantity > 1) {
      onQuantityChange(item.product_id, item.quantity - 1);
    }
  };

  const handleIncrease = () => {
    onQuantityChange(item.product_id, item.quantity + 1);
  };

  return (
    <Card style={styles.card} elevation={1}>
      <Card.Content style={styles.content}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text variant="titleMedium" style={styles.name}>
              {item.name}
            </Text>
            <Text variant="bodySmall" style={styles.styleNo}>
              款号: {item.style_no}
            </Text>
          </View>
          <IconButton
            icon="delete-outline"
            size={20}
            iconColor="#ef4444"
            onPress={() => onRemove(item.product_id)}
            style={styles.deleteButton}
          />
        </View>

        <View style={styles.specs}>
          {item.color ? (
            <View style={styles.specBadge}>
              <Text variant="labelSmall" style={styles.specText}>
                {item.color}
              </Text>
            </View>
          ) : null}
          {item.size ? (
            <View style={styles.specBadge}>
              <Text variant="labelSmall" style={styles.specText}>
                {item.size}
              </Text>
            </View>
          ) : null}
          <Text variant="bodySmall" style={styles.unitPrice}>
            单价: {formatCurrency(item.unit_price)}
          </Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.quantityControl}>
            <IconButton
              icon="minus"
              size={18}
              onPress={handleDecrease}
              disabled={item.quantity <= 1}
              style={styles.quantityButton}
            />
            <Text variant="titleMedium" style={styles.quantityText}>
              {item.quantity}
            </Text>
            <IconButton
              icon="plus"
              size={18}
              onPress={handleIncrease}
              style={styles.quantityButton}
            />
          </View>
          <Text variant="titleMedium" style={styles.subtotal}>
            小计: {formatCurrency(item.subtotal)}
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
  content: {
    paddingVertical: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    fontWeight: '600',
  },
  styleNo: {
    color: '#6b7280',
    marginTop: 2,
  },
  deleteButton: {
    margin: 0,
  },
  specs: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 6,
    gap: 6,
  },
  specBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  specText: {
    color: '#4b5563',
  },
  unitPrice: {
    color: '#6b7280',
    marginLeft: 4,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quantityButton: {
    borderRadius: 6,
  },
  quantityButtonLabel: {
    fontSize: 14,
    marginHorizontal: 0,
  },
  quantityText: {
    fontWeight: '600',
    minWidth: 24,
    textAlign: 'center',
  },
  subtotal: {
    fontWeight: '700',
    color: '#2563eb',
  },
});
