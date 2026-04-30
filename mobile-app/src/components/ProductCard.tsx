import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Chip, Icon } from 'react-native-paper';
import { formatCurrency } from '@/utils/format';
import type { Product } from '@/types/product';
import TouchableGlass from '@/components/TouchableGlass';
import LGIcon from '@/components/LGIcon';
import { LGColors, LGRadius, LGShadows, LGSpacing } from '@/theme/liquidGlass';

interface ProductCardProps {
  product: Product;
  onPress: (product: Product) => void;
  onDelete: (product: Product) => void;
  onCopy: (product: Product) => void;
}

export default function ProductCard({ product, onPress, onDelete, onCopy }: ProductCardProps) {
  const stockStatus = () => {
    if (product.stock_quantity <= 0) {
      return { label: '售罄', color: LGColors.error, bg: LGColors.errorLight };
    }
    if (product.stock_quantity < 5) {
      return { label: '充足', color: LGColors.success, bg: LGColors.successLight };
    }
    return { label: '爆仓', color: LGColors.success, bg: LGColors.successLight };
  };

  const status = stockStatus();
  const fabricTags = [
    { name: product.fabric1, ratio: product.fabric1_ratio },
    { name: product.fabric2, ratio: product.fabric2_ratio },
    { name: product.fabric3, ratio: product.fabric3_ratio },
    { name: product.fabric4, ratio: product.fabric4_ratio },
    { name: product.fabric5, ratio: product.fabric5_ratio },
  ]
    .map(item => {
      const name = item.name?.trim();
      if (!name) return '';
      const ratio = item.ratio?.trim();
      return ratio ? `${name} ${ratio}` : name;
    })
    .filter(Boolean);

  const hasTags = product.category || product.color || product.size || fabricTags.length > 0;

  return (
    <View style={styles.cardOuter}>
      <TouchableGlass onPress={() => onPress(product)}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleBlock}>
              <View style={styles.nameRow}>
                <LGIcon name="tshirt" size={18} color={LGColors.primary} style={styles.nameIcon} />
                <Text style={styles.name} numberOfLines={2}>
                  {product.name || '未命名商品'}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Icon source="barcode" size={14} color={LGColors.textMuted} />
                <Text style={styles.barcode} numberOfLines={1}>
                  {product.barcode || '—'}
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableGlass onPress={() => onCopy(product)} style={[styles.actionButtonGlass, { marginEnd: 4 }]}>
                <LGIcon name="content-copy" size={18} color={LGColors.primary} />
              </TouchableGlass>
              {(!product.sold_quantity || product.sold_quantity <= 0) && (
                <TouchableGlass onPress={() => onDelete(product)} style={[styles.actionButtonGlass, { marginEnd: 4 }]}>
                  <LGIcon name="delete-outline" size={19} color={LGColors.error} />
                </TouchableGlass>
              )}
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.specs}>
            <Text style={styles.styleNo} numberOfLines={1}>
              <Text style={styles.styleLabel}>款号 </Text>
              {product.style_no || '—'}
            </Text>
            {product.supplier?.trim() ? (
              <Text style={styles.supplierText} numberOfLines={1}>
                {product.supplier.trim()}
              </Text>
            ) : null}
            <View style={[styles.stockBadge, { backgroundColor: status.bg }]}>
              <Text style={[styles.stockText, { color: status.color }]}>{status.label}</Text>
            </View>
          </View>

          <View style={styles.footer}>
            <View style={styles.footerCell}>
              <Text style={styles.labelInline}>销售价</Text>
              <Text style={styles.salePrice} numberOfLines={1}>
                {formatCurrency(product.sale_price)}
              </Text>
            </View>
            <View style={styles.rightStats}>
              {product.sold_quantity > 0 && (
                <View style={styles.statItem}>
                  <Text style={[styles.labelInline, { color: LGColors.success, fontWeight: '800' }]}>已售</Text>
                  <Text style={[styles.stockQuantity, { color: LGColors.success, marginEnd: -4 }]}>
                    {product.sold_quantity}
                  </Text>
                </View>
              )}
              <View style={styles.statItem}>
                <Text style={styles.labelInline}>库存</Text>
                <Text
                  style={[
                    styles.stockQuantity,
                    product.stock_quantity <= 0 && styles.stockZero,
                  ]}
                >
                  {product.stock_quantity}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableGlass>

      {hasTags && (
        <View style={styles.tagsOverlay} pointerEvents="box-none">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tags}
            scrollEventThrottle={16}
          >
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
                style={[styles.tag, { backgroundColor: LGColors.iridescentPink }]}
                textStyle={[styles.tagText, { color: LGColors.accentDark }]}
              >
                {product.color}
              </Chip>
            ) : null}
            {product.size ? (
              <Chip
                mode="flat"
                compact
                style={[styles.tag, { backgroundColor: LGColors.iridescentGreen }]}
                textStyle={[styles.tagText, { color: LGColors.success }]}
              >
                {product.size}
              </Chip>
            ) : null}
            {fabricTags.map((fabricText, index) => (
              <Chip
                key={`${fabricText}-${index}`}
                mode="flat"
                compact
                style={[styles.tag, { backgroundColor: LGColors.iridescentBlue }]}
                textStyle={[styles.tagText, { color: LGColors.secondaryDark }]}
              >
                {fabricText}
              </Chip>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardOuter: {
    marginHorizontal: LGSpacing.lg,
    marginBottom: LGSpacing.sm,
  },
  card: {
    backgroundColor: LGColors.bgCardSolid,
    borderRadius: LGRadius.md,
    paddingVertical: LGSpacing.md,
    paddingHorizontal: LGSpacing.md,
    paddingBottom: 40,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    ...LGShadows.subtle,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: LGSpacing.sm,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameIcon: {
    marginRight: 5,
    marginTop: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 5,
    marginStart: 3,
  },
  name: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
    color: LGColors.textPrimary,
    lineHeight: 22,
  },
  barcode: {
    flex: 1,
    fontSize: 12,
    color: LGColors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -2,
    marginRight: -6,
  },
  actionButtonGlass: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.bgCard,
    borderWidth: 1.5,
    borderColor: LGColors.borderSubtle,
  },
  divider: {
    height: 1,
    backgroundColor: LGColors.borderSubtle,
    marginVertical: LGSpacing.sm,
  },
  specs: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: LGSpacing.sm,
    marginBottom: LGSpacing.xs,
  },
  styleLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: LGColors.textMuted,
  },
  styleNo: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: '800',
    color: LGColors.red,
  },
  supplierText: {
    fontSize: 13,
    fontWeight: '500',
    color: LGColors.textMuted,
    maxWidth: 120,
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: LGRadius.pill,
  },
  stockText: {
    fontSize: 11,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: LGSpacing.xs,
  },
  footerCell: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rightStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: LGSpacing.lg,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  labelInline: {
    fontSize: 12,
    fontWeight: '600',
    color: LGColors.textMuted,
    letterSpacing: 0.2,
    marginTop: 2,
  },
  salePrice: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.3,
    color: LGColors.primary,
    flexShrink: 1,
  },
  stockQuantity: {
    fontSize: 19,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
    color: LGColors.success,
    marginEnd: 9,
  },
  stockZero: {
    color: LGColors.error,
  },
  tagsOverlay: {
    position: 'absolute',
    bottom: 0,
    height: 42,
    left: LGSpacing.md,
    right: LGSpacing.md,
  },
  tags: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    paddingRight: 8,
  },
  tag: {
    alignSelf: 'center',
    justifyContent: 'center',
  },
  tagText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 21,
    textAlign: 'center',
    marginTop: 0,
    marginBottom: 0,
    paddingVertical: 0,
    includeFontPadding: false,
  },
});
