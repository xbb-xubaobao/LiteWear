import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, IconButton, Chip } from 'react-native-paper';
import { formatCurrency } from '@/utils/format';
import type { Product } from '@/types/product';
import TouchableGlass from '@/components/TouchableGlass';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

interface ProductCardProps {
  product: Product;
  onPress: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export default function ProductCard({ product, onPress, onDelete }: ProductCardProps) {
  const stockStatus = () => {
    if (product.stock_quantity <= 0) {
      return { label: '无货', color: LGColors.error, bg: LGColors.errorLight };
    }
    if (product.stock_quantity < 10) {
      return { label: '不足', color: LGColors.warning, bg: LGColors.warningLight };
    }
    return { label: '充足', color: LGColors.success, bg: LGColors.successLight };
  };

  const status = stockStatus();

  return (
    <TouchableGlass onPress={() => onPress(product)} style={[styles.cardOuter, { borderWidth: 0 }]}>
      <View style={styles.card}>
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.name} numberOfLines={1}>{product.name || '未命名商品'}</Text>
            <Text style={styles.barcode}>{product.barcode}</Text>
          </View>
          <IconButton
            icon="delete-outline"
            size={18}
            iconColor={LGColors.error}
            onPress={() => onDelete(product)}
            style={styles.deleteButton}
          />
        </View>

        <View style={styles.specs}>
          <Text style={styles.styleNo}>款号: {product.style_no}</Text>
          <View style={[styles.stockBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.stockText, { color: status.color }]}>{status.label}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <View style={styles.priceContainer}>
            <Text style={styles.label}>销售价</Text>
            <Text style={styles.salePrice}>{formatCurrency(product.sale_price)}</Text>
          </View>
          <View style={styles.stockContainer}>
            <Text style={styles.label}>库存</Text>
            <Text style={[
              styles.stockQuantity,
              product.stock_quantity <= 0 && styles.stockZero
            ]}>{product.stock_quantity}</Text>
          </View>
        </View>

        {(product.category || product.color || product.size) && (
          <View style={styles.tags}>
            {product.category ? (
              <Chip
                mode="flat"
                compact
                style={[styles.tag, { backgroundColor: LGColors.chipPrimary }]}
                textStyle={[styles.tagText, { color: LGColors.primary }]}
              >
                {product.category}
              </Chip>
            ) : null}
            {product.color ? (
              <Chip
                mode="flat"
                compact
                style={[styles.tag, { backgroundColor: LGColors.iridescentPink, marginLeft: 6 }]}
                textStyle={[styles.tagText, { color: LGColors.accentDark }]}
              >
                {product.color}
              </Chip>
            ) : null}
            {product.size ? (
              <Chip
                mode="flat"
                compact
                style={[styles.tag, { backgroundColor: LGColors.iridescentGreen, marginLeft: 6 }]}
                textStyle={[styles.tagText, { color: LGColors.success }]}
              >
                {product.size}
              </Chip>
            ) : null}
          </View>
        )}
      </View>
    </TouchableGlass>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    marginHorizontal: 16,
    marginVertical: 6,
  },
  card: {
    backgroundColor: LGColors.bgCardSolid,
    borderRadius: LGRadius.lg,
    padding: 14,
    ...LGShadows.card,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 2,
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.textPrimary,
    marginBottom: 2,
  },
  barcode: {
    fontSize: 12,
    marginTop: 2,
    color: LGColors.textMuted,
    fontFamily: 'monospace',
  },
  deleteButton: {
    margin: -4,
  },
  specs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  styleNo: {
    fontSize: 15,
    fontWeight: '700',
    color: LGColors.textSecondary,
  },
  stockBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  stockText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 1,
  },
  priceContainer: {
    alignItems: 'center',
    marginStart: 0,
  },
  stockContainer: {
    alignItems: 'center',
    marginEnd: 7,
  },
  label: {
    fontSize: 11,
    color: LGColors.textMuted,
    marginBottom: 2,
  },
  salePrice: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.primary,
  },
  stockQuantity: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.success,
  },
  stockZero: {
    color: LGColors.error,
  },
  tags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  tag: {
    height: 22,
  },
  tagText: {
    fontSize: 11,
    marginVertical: 0,
  },
});