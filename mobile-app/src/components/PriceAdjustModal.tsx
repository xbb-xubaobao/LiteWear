import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import {
  Modal,
  Portal,
  Text,
  Button,
  TextInput,
  List,
  Chip,
  SegmentedButtons,
} from 'react-native-paper';
import { useCartStore } from '@/hooks/useCartStore';
import { formatCurrency } from '@/utils/format';

interface PriceAdjustModalProps {
  visible: boolean;
  onDismiss: () => void;
}

export default function PriceAdjustModal({ visible, onDismiss }: PriceAdjustModalProps) {
  const [activeTab, setActiveTab] = useState<'single' | 'order'>('single');
  const items = useCartStore((state) => state.items);
  const updateItemPrice = useCartStore((state) => state.updateItemPrice);
  const setDiscount = useCartStore((state) => state.setDiscount);
  const totalAmount = useCartStore((state) => state.totalAmount());

  // Custom tab buttons
  const TabButton = ({ tab, label }: { tab: 'single' | 'order'; label: string }) => (
    <TouchableOpacity
      onPress={() => {
        setActiveTab(tab);
        setPriceError('');
        setDiscountError('');
      }}
      style={[
        styles.tabButton,
        activeTab === tab && styles.tabButtonActive,
      ]}
    >
      <Text
        variant="bodyMedium"
        style={[
          styles.tabButtonText,
          activeTab === tab && styles.tabButtonTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  // Single item price adjustment
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [priceError, setPriceError] = useState('');

  // Order discount
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState('');
  const [discountError, setDiscountError] = useState('');

  const selectedProduct = items.find((item) => item.product_id === selectedProductId);

  const handleApplySinglePrice = useCallback(() => {
    if (!selectedProductId) {
      setPriceError('请选择商品');
      return;
    }
    const price = parseFloat(newPrice);
    if (isNaN(price) || price <= 0) {
      setPriceError('请输入有效的价格（大于0）');
      return;
    }
    updateItemPrice(selectedProductId, price);
    setNewPrice('');
    setPriceError('');
    onDismiss();
  }, [selectedProductId, newPrice, updateItemPrice, onDismiss]);

  const handleApplyDiscount = useCallback(() => {
    const value = parseFloat(discountValue);
    if (isNaN(value) || value < 0) {
      setDiscountError('请输入有效的折扣值');
      return;
    }
    if (discountType === 'percentage') {
      if (value > 100) {
        setDiscountError('折扣比例不能超过100%');
        return;
      }
      setDiscount('percentage', value);
    } else {
      if (value > totalAmount) {
        setDiscountError('固定折扣不能超过商品合计金额');
        return;
      }
      setDiscount('fixed', value);
    }
    setDiscountValue('');
    setDiscountError('');
    onDismiss();
  }, [discountType, discountValue, totalAmount, setDiscount, onDismiss]);

  const handleDismiss = useCallback(() => {
    setNewPrice('');
    setPriceError('');
    setDiscountValue('');
    setDiscountError('');
    setSelectedProductId(null);
    onDismiss();
  }, [onDismiss]);

  const handleSelectProduct = useCallback((productId: number) => {
    setSelectedProductId(productId);
    const product = items.find((item) => item.product_id === productId);
    if (product) {
      setNewPrice(product.unit_price.toString());
    }
    setPriceError('');
  }, [items]);

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={handleDismiss}
        contentContainerStyle={styles.modalContainer}
      >
        <Text variant="titleLarge" style={styles.title}>
          价格调整
        </Text>

        {/* Custom Tab Buttons */}
        <View style={styles.tabs}>
          <TabButton tab="single" label="单品改价" />
          <TabButton tab="order" label="整单折扣" />
        </View>

        <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {activeTab === 'single' ? (
            <View style={styles.tabContent}>
              {/* Product selector */}
              <Text variant="bodyMedium" style={styles.sectionLabel}>
                选择商品
              </Text>
              {items.length === 0 ? (
                <Text variant="bodyMedium" style={styles.emptyText}>
                  购物车为空
                </Text>
              ) : (
                items.map((item) => (
                  <List.Item
                    key={item.product_id}
                    title={item.name}
                    description={`${item.style_no} | ${item.color || '-'} | ${item.size || '-'} | 原价: ${formatCurrency(item.original_price)}`}
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon={
                          selectedProductId === item.product_id
                            ? 'radiobox-marked'
                            : 'radiobox-blank'
                        }
                      />
                    )}
                    onPress={() => handleSelectProduct(item.product_id)}
                    style={
                      selectedProductId === item.product_id
                        ? styles.selectedItem
                        : undefined
                    }
                  />
                ))
              )}

              {/* New price input */}
              {selectedProduct && (
                <View style={styles.priceInputSection}>
                  <TextInput
                    label="新价格"
                    value={newPrice}
                    onChangeText={(text) => {
                      setNewPrice(text);
                      setPriceError('');
                    }}
                    keyboardType="decimal-pad"
                    mode="outlined"
                    error={!!priceError}
                    style={styles.input}
                    left={<TextInput.Affix text="¥" />}
                  />
                  {priceError ? (
                    <Text variant="bodySmall" style={styles.errorText}>
                      {priceError}
                    </Text>
                  ) : null}
                  <View style={styles.priceComparison}>
                    <Text variant="bodySmall" style={styles.priceComparisonText}>
                      原价: {formatCurrency(selectedProduct.original_price)}
                    </Text>
                    <Text variant="bodySmall" style={styles.priceComparisonText}>
                      现价: {formatCurrency(newPrice || '0')}
                    </Text>
                  </View>
                </View>
              )}

              <Button
                mode="contained"
                onPress={handleApplySinglePrice}
                disabled={!selectedProductId || !newPrice}
                style={styles.applyButton}
              >
                应用改价
              </Button>
            </View>
          ) : (
            <View style={styles.tabContent}>
              {/* Discount type selector */}
              <Text variant="bodyMedium" style={styles.sectionLabel}>
                折扣类型
              </Text>
              <SegmentedButtons
                value={discountType}
                onValueChange={(value) => setDiscountType(value as 'percentage' | 'fixed')}
                buttons={[
                  { value: 'percentage', label: '百分比折扣' },
                  { value: 'fixed', label: '固定金额' },
                ]}
                style={styles.segmentedButtons}
              />

              {/* Discount value input */}
              <View style={styles.discountInputSection}>
                <TextInput
                  label={discountType === 'percentage' ? '折扣比例 (%)' : '折扣金额 (¥)'}
                  value={discountValue}
                  onChangeText={(text) => {
                    setDiscountValue(text);
                    setDiscountError('');
                  }}
                  keyboardType="decimal-pad"
                  mode="outlined"
                  error={!!discountError}
                  style={styles.input}
                  right={
                    <TextInput.Affix
                      text={discountType === 'percentage' ? '%' : '¥'}
                    />
                  }
                />
                {discountError ? (
                  <Text variant="bodySmall" style={styles.errorText}>
                    {discountError}
                  </Text>
                ) : null}

                {/* Quick discount buttons */}
                {discountType === 'percentage' && (
                  <View style={styles.quickDiscountRow}>
                    {[5, 10, 15, 20, 50].map((pct) => (
                      <Chip
                        key={pct}
                        selected={discountValue === pct.toString()}
                        onPress={() => setDiscountValue(pct.toString())}
                        style={styles.quickChip}
                      >
                        {pct}%
                      </Chip>
                    ))}
                  </View>
                )}

                {/* Preview */}
                <View style={styles.discountPreview}>
                  <Text variant="bodySmall" style={styles.previewText}>
                    商品合计: {formatCurrency(totalAmount)}
                  </Text>
                  {discountValue && !isNaN(parseFloat(discountValue)) && (
                    <Text variant="bodySmall" style={styles.previewText}>
                      {discountType === 'percentage'
                        ? `折扣金额: ${formatCurrency(totalAmount * (parseFloat(discountValue) / 100))}`
                        : `折扣金额: ${formatCurrency(Math.min(parseFloat(discountValue), totalAmount))}`}
                    </Text>
                  )}
                </View>
              </View>

              <Button
                mode="contained"
                onPress={handleApplyDiscount}
                disabled={!discountValue}
                style={styles.applyButton}
              >
                应用折扣
              </Button>
            </View>
          )}
        </ScrollView>

        <Button mode="text" onPress={handleDismiss} style={styles.cancelButton}>
          取消
        </Button>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    backgroundColor: 'white',
    margin: 20,
    borderRadius: 16,
    padding: 16,
    maxHeight: '80%',
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  tabs: {
    flexDirection: 'row',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabButtonActive: {
    borderBottomColor: '#1976D2',
  },
  tabButtonText: {
    color: '#6b7280',
  },
  tabButtonTextActive: {
    color: '#1976D2',
    fontWeight: '600',
  },
  scrollContent: {
    maxHeight: 400,
  },
  tabContent: {
    paddingVertical: 8,
  },
  sectionLabel: {
    fontWeight: '600',
    marginBottom: 8,
    color: '#374151',
  },
  emptyText: {
    color: '#9ca3af',
    textAlign: 'center',
    paddingVertical: 16,
  },
  selectedItem: {
    backgroundColor: '#eff6ff',
    borderRadius: 8,
  },
  priceInputSection: {
    marginTop: 12,
    gap: 8,
  },
  discountInputSection: {
    marginTop: 12,
    gap: 8,
  },
  input: {
    backgroundColor: 'white',
  },
  errorText: {
    color: '#ef4444',
    marginTop: 4,
  },
  priceComparison: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  priceComparisonText: {
    color: '#6b7280',
  },
  segmentedButtons: {
    marginBottom: 12,
  },
  quickDiscountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  quickChip: {
    marginRight: 0,
  },
  discountPreview: {
    backgroundColor: '#f9fafb',
    padding: 12,
    borderRadius: 8,
    gap: 4,
    marginTop: 4,
  },
  previewText: {
    color: '#4b5563',
  },
  applyButton: {
    marginTop: 16,
    borderRadius: 8,
  },
  cancelButton: {
    marginTop: 4,
  },
});
