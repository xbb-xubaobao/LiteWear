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
    if (item.quantity < item.stock_quantity) {
      onQuantityChange(item.product_id, item.quantity + 1);
    }
  };

  return (
    <TouchableGlass onPress={() => {}} style={styles.cardOuter}>
      <View style={styles.card}>
        <View style={styles.productHeader}>
          <Text style={styles.productName} numberOfLines={2}>{item.name}</Text>
          <View style={styles.topRightContainer}>
            <View style={[styles.stockBadge, item.stock_quantity > 0 ? styles.stockBadgeIn : styles.stockBadgeOut]}>
              <Text style={[styles.stockBadgeText, item.stock_quantity > 0 ? styles.stockBadgeTextIn : styles.stockBadgeTextOut]}>
                {item.stock_quantity > 0 ? `${item.stock_quantity}件在售` : '无库存'}
              </Text>
            </View>
            <TouchableGlass onPress={() => onRemove(item.product_id)} style={styles.deleteButtonGlass}>
              <IconButton
                icon="delete-outline"
                size={18}
                iconColor={LGColors.error}
                style={{ margin: 0, padding: 0 }}
              />
            </TouchableGlass>
          </View>
        </View>

        <View style={styles.productMetaRow}>
          <View style={[styles.metaTag, { backgroundColor: LGColors.chipPrimary }]}>
            <Text style={styles.metaTagLabel}>款号</Text>
            <Text style={[styles.metaTagValue, { fontSize: 15 }]}>{item.style_no}</Text>
          </View>
          {item.color && (
            <View style={[styles.metaTag, { backgroundColor: LGColors.iridescentPink }]}>
              <Text style={[styles.metaTagValue, { color: LGColors.accentDark }]}>{item.color}</Text>
            </View>
          )}
          {item.size && (
            <View style={[styles.metaTag, { backgroundColor: LGColors.iridescentBlue }]}>
              <Text style={[styles.metaTagValue, { color: LGColors.secondaryDark }]}>{item.size}</Text>
            </View>
          )}
        </View>

        <View style={styles.priceSection}>
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>单价</Text>
            <View style={styles.priceRow}>
              {item.original_price !== item.unit_price && (
                <Text style={styles.originalPrice}>{formatCurrency(item.original_price)}</Text>
              )}
              <Text style={[styles.unitPrice, item.original_price !== item.unit_price && styles.adjustedPrice]}>
                {formatCurrency(item.unit_price)}
              </Text>
            </View>
          </View>
          <View style={styles.barcodeContainer}>
            <Text style={styles.barcodeLabel}>条码</Text>
            <Text style={styles.productBarcode}>{item.barcode}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.quantityControl}>
            <TouchableGlass onPress={handleDecrease} style={styles.quantityButtonGlass}>
              <IconButton
                icon="minus"
                size={17}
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
                size={17}
                disabled={item.quantity >= item.stock_quantity}
                iconColor={LGColors.textPrimary}
                style={{ margin: 0, padding: 0 }}
              />
            </TouchableGlass>
          </View>
          <View style={styles.subtotalContainer}>
            <Text style={styles.subtotalLabel}>小计</Text>
            <Text style={styles.subtotal}>{formatCurrency(item.subtotal)}</Text>
          </View>
        </View>
      </View>
    </TouchableGlass>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    marginHorizontal: 12,
    marginVertical: 7,
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    ...LGShadows.card,
    overflow: 'hidden',
  },
  card: {
    paddingStart: 15,
    paddingEnd: 15,
    paddingTop: 10,
    paddingBottom: 8,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  productName: {
    fontWeight: '800',
    fontSize: 20,
    color: LGColors.textPrimary,
    letterSpacing: -0.3,
    flex: 1,
    marginRight: 0,
    lineHeight: 24,
  },
  topRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stockBadgeContainer: {
    alignItems: 'flex-end',
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: LGRadius.pill,
  },
  stockBadgeIn: {
    backgroundColor: LGColors.successLight,
  },
  stockBadgeOut: {
    backgroundColor: LGColors.errorLight,
  },
  stockBadgeText: {
    fontSize: 15,
    fontWeight: '700',
  },
  stockBadgeTextIn: {
    color: LGColors.success,
  },
  stockBadgeTextOut: {
    color: LGColors.error,
  },
  productMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8, 
    marginBottom: 2,
    marginStart: -5, 
  },
  metaTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: LGRadius.md,
  },
  metaTagLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: LGColors.textMuted,
    marginRight: 3,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaTagValue: {
    fontSize: 13,
    fontWeight: '700',
    color: LGColors.primary,
  },
  priceSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 1,
    paddingTop: 3,
  },
  priceContainer: {
    flex: 1,
    marginStart: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  originalPrice: {
    fontWeight: '600',
    color: LGColors.textMuted,
    fontSize: 13,
    textDecorationLine: 'line-through',
  },
  adjustedPrice: {
    color: LGColors.primary,
  },
  priceLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: LGColors.textMuted,
    marginBottom: 0,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  unitPrice: {
    fontWeight: '700',
    color: LGColors.textPrimary,
    fontSize: 16,
  },
  barcodeContainer: {
    alignItems: 'flex-end',
  },
  barcodeLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: LGColors.textMuted,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  productBarcode: {
    fontSize: 12,
    color: LGColors.textSecondary,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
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
    paddingVertical: 6,
    minWidth: 50,
    alignItems: 'center',
  },
  quantityText: {
    fontWeight: '800',
    fontSize: 14,
    color: LGColors.primary,
  },
  subtotalContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  subtotalLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: LGColors.textMuted,
    marginBottom: 0,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  subtotal: {
    fontWeight: '800',
    color: LGColors.primary,
    fontSize: 20,
    letterSpacing: -0.3,
  },
  deleteButtonGlass: {
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.bgCard,
    borderWidth: 1.5,
    borderColor: LGColors.borderSubtle,
    marginEnd: -5,
  },
});
