import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, IconButton } from 'react-native-paper';
import { useCartStore } from '@/hooks/useCartStore';
import { formatCurrency } from '@/utils/format';
import type { CartItem as CartItemType } from '@/hooks/useCartStore';
import TouchableGlass from '@/components/TouchableGlass';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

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
    <TouchableGlass onPress={() => {}} style={styles.cardOuter}>
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.styleNo}>{item.style_no}</Text>
          </View>
          <IconButton
            icon="delete-outline"
            size={18}
            iconColor={LGColors.error}
            onPress={() => onRemove(item.product_id)}
            style={styles.deleteButton}
          />
        </View>

        <View style={styles.specs}>
          {item.color ? (
            <View style={[styles.specBadge, { backgroundColor: LGColors.iridescentPink }]}>
              <Text style={[styles.specText, { color: LGColors.accentDark }]}>{item.color}</Text>
            </View>
          ) : null}
          {item.size ? (
            <View style={[styles.specBadge, { backgroundColor: LGColors.iridescentGreen }]}>
              <Text style={[styles.specText, { color: LGColors.success }]}>{item.size}</Text>
            </View>
          ) : null}
          <Text style={styles.unitPrice}>{formatCurrency(item.unit_price)}</Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.quantityControl}>
            <TouchableGlass onPress={handleDecrease} style={styles.quantityButtonGlass}>
              <IconButton
                icon="minus"
                size={14}
                disabled={item.quantity <= 1}
                iconColor={LGColors.textPrimary}
                style={{ margin: 0, padding: 0 }}
              />
            </TouchableGlass>
            <View style={styles.quantityBadge}>
              <Text style={styles.quantityText}>{item.quantity}</Text>
            </View>
            <TouchableGlass onPress={handleIncrease} style={styles.quantityButtonGlass}>
              <IconButton
                icon="plus"
                size={14}
                iconColor={LGColors.textPrimary}
                style={{ margin: 0, padding: 0 }}
              />
            </TouchableGlass>
          </View>
          <Text style={styles.subtotal}>{formatCurrency(item.subtotal)}</Text>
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
  card: {
    padding: 14,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleContainer: { flex: 1, marginRight: 8 },
  name: {
    fontWeight: '700', fontSize: 16,
    color: LGColors.textPrimary, letterSpacing: -0.2,
  },
  styleNo: { color: LGColors.textMuted, marginTop: 2, fontSize: 12 },
  deleteButton: { margin: -4 },
  specs: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 6,
  },
  specBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: LGRadius.pill,
  },
  specText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  unitPrice: {
    color: LGColors.textMuted,
    fontSize: 13,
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
    gap: 6,
  },
  quantityButtonGlass: {
    borderRadius: 10,
    backgroundColor: LGColors.bgInput,
  },
  quantityBadge: {
    backgroundColor: LGColors.iridescentPurple,
    borderRadius: LGRadius.pill,
    paddingHorizontal: 12,
    paddingVertical: 3,
    minWidth: 34,
    alignItems: 'center',
  },
  quantityText: {
    fontWeight: '800', fontSize: 14,
    color: LGColors.primary,
  },
  subtotal: {
    fontWeight: '800',
    color: LGColors.primary,
    fontSize: 18,
    letterSpacing: -0.3,
  },
});
