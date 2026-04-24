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
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

interface PriceAdjustModalProps {
  visible: boolean;
  onDismiss: () => void;
}

export default function PriceAdjustModal({ visible, onDismiss }: PriceAdjustModalProps) {
  const [activeTab, setActiveTab] = useState<'single' | 'order'>('order');
  const items = useCartStore((state) => state.items);
  const updateItemPrice = useCartStore((state) => state.updateItemPrice);
  const setDiscount = useCartStore((state) => state.setDiscount);
  const totalAmount = useCartStore((state) => state.totalAmount());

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
        style={[
          styles.tabButtonText,
          activeTab === tab && styles.tabButtonTextActive,
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const [priceError, setPriceError] = useState('');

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
      setDiscount('percentage', 100 - value);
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

  const handleResetPrices = useCallback(() => {
    items.forEach((item) => {
      if (item.unit_price !== item.original_price) {
        updateItemPrice(item.product_id, item.original_price);
      }
    });
    setDiscount('none', 0);
    setNewPrice('');
    setPriceError('');
    setDiscountValue('');
    setDiscountError('');
    setSelectedProductId(null);
    onDismiss();
  }, [items, updateItemPrice, setDiscount, onDismiss]);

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
        <Text style={styles.title}>
          价格调整
        </Text>

        <View style={styles.tabs}>
          <TabButton tab="order" label="整单折扣" />
          <TabButton tab="single" label="单品改价" />
        </View>

        <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {activeTab === 'single' ? (
            <View style={styles.tabContent}>
              <Text style={styles.sectionLabel}>
                选择商品
              </Text>
              {items.length === 0 ? (
                <Text style={styles.emptyText}>
                  购物车为空
                </Text>
              ) : (
                items.map((item) => (
                  <List.Item
                    key={item.product_id}
                    title={item.name}
                    description={`${item.style_no} | ${item.color || '-'} | ${item.size || '-'} | 原价: ${formatCurrency(item.original_price)}`}
                    titleStyle={{ color: LGColors.textPrimary, fontWeight: '600',marginStart: -8 }}
                    descriptionStyle={{ color: LGColors.textMuted, fontSize: 12, fontWeight: '600',marginTop: 1,marginStart: -8 }}
                    left={(props) => (
                      <List.Icon
                        {...props}
                        icon={
                          selectedProductId === item.product_id
                            ? 'radiobox-marked'
                            : 'radiobox-blank'
                        }
                        color={selectedProductId === item.product_id ? LGColors.primary : LGColors.textMuted}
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
                    outlineColor={LGColors.borderStrong}
                    activeOutlineColor={LGColors.primary}
                    textColor={LGColors.textPrimary}
                    left={<TextInput.Affix text="¥" />}
                  />
                  {priceError ? (
                    <Text style={styles.errorText}>{priceError}</Text>
                  ) : null}
                  <View style={styles.priceComparison}>
                    <Text style={styles.priceComparisonText}>
                      原价: {formatCurrency(selectedProduct.original_price)}
                    </Text>
                    <Text style={styles.priceComparisonText}>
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
                buttonColor={LGColors.primary}
                textColor="#FFFFFF"
              >
                应用改价
              </Button>
            </View>
          ) : (
            <View style={styles.tabContent}>
              <Text style={styles.sectionLabel}>
                折扣类型
              </Text>
              <SegmentedButtons
                value={discountType}
                onValueChange={(value) => setDiscountType(value as 'percentage' | 'fixed')}
                buttons={[
                  { 
                    value: 'percentage', 
                    label: '百分比折扣',
                    style: discountType === 'percentage' ? styles.segmentedButtonActive : styles.segmentedButton,
                    checkedColor: '#FFFFFF',
                  },
                  { 
                    value: 'fixed', 
                    label: '固定金额',
                    style: discountType === 'fixed' ? styles.segmentedButtonActive : styles.segmentedButton,
                    checkedColor: '#FFFFFF',
                  },
                ]}
                style={styles.segmentedButtons}
              />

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
                  outlineColor={LGColors.borderStrong}
                  activeOutlineColor={LGColors.primary}
                  textColor={LGColors.textPrimary}
                  right={
                    <TextInput.Affix
                      text={discountType === 'percentage' ? '%' : '¥'}
                    />
                  }
                />
                {discountError ? (
                  <Text style={styles.errorText}>{discountError}</Text>
                ) : null}

                {discountType === 'percentage' && (
                  <View style={styles.quickDiscountRow}>
                    {[98, 97, 96, 95, 93, 92, 90, 88, 85, 80, 70, 60, 50].map((pct) => (
                      <Chip
                        key={pct}
                        selected={discountValue === pct.toString()}
                        onPress={() => setDiscountValue(pct.toString())}
                        style={styles.quickChip}
                        textStyle={{ fontSize: 12 ,marginVertical: 4,}}
                        selectedColor={LGColors.primary}
                      >
                        {pct}%
                      </Chip>
                    ))}
                  </View>
                )}

                <View style={styles.discountPreview}>
                  <Text style={styles.previewText}>
                    商品合计: {formatCurrency(totalAmount)}
                  </Text>
                  {discountValue && !isNaN(parseFloat(discountValue)) && (
                    <Text style={styles.previewText}>
                      {discountType === 'percentage'
                        ? `折扣金额: ${formatCurrency(totalAmount * ((100 - parseFloat(discountValue)) / 100))}`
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
                buttonColor={LGColors.primary}
                textColor="#FFFFFF"
              >
                应用折扣
              </Button>
            </View>
          )}
        </ScrollView>

        <View style={styles.buttonRow}>
          <Button
            mode="contained"
            onPress={handleResetPrices}
            style={styles.resetButton}
            buttonColor={LGColors.secondary}
            textColor="#FFFFFF"
          >
            恢复原价
          </Button>
          <Button
            mode="contained"
            onPress={handleDismiss}
            style={styles.cancelButton}
            buttonColor={LGColors.bgInput}
            textColor={LGColors.textMuted}
          >
            取消
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    backgroundColor: LGColors.bgCardSolid,
    margin: 20,
    borderRadius: LGRadius.lg,
    padding: 16,
    maxHeight: '80%',
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    ...LGShadows.card,
  },
  title: {
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 12,
    fontSize: 20,
    color: LGColors.textPrimary,
    letterSpacing: 0.5,
  },
  tabs: {
    flexDirection: 'row',
    marginBottom: 12,
    backgroundColor: LGColors.bgInput,
    borderRadius: LGRadius.pill,
    padding: 3,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: LGRadius.pill,
  },
  tabButtonActive: {
    backgroundColor: LGColors.primary,
    ...LGShadows.subtle,
  },
  tabButtonText: {
    color: LGColors.textMuted,
    fontWeight: '600',
    fontSize: 13,
  },
  tabButtonTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  scrollContent: {
    maxHeight: 400,
  },
  tabContent: {
    paddingVertical: 8,
  },
  sectionLabel: {
    fontWeight: '800',
    marginBottom: 8,
    color: LGColors.primary,
    fontSize: 13,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  emptyText: {
    color: LGColors.textMuted,
    textAlign: 'center',
    paddingVertical: 16,
    fontSize: 14,
  },
  selectedItem: {
    backgroundColor: LGColors.iridescentPurple,
    borderRadius: 50,
  },
  priceInputSection: {
    marginTop: 12,
    gap: 8,
  },
  discountInputSection: {
    marginTop: 0,
    gap: 8,
  },
  input: {
    backgroundColor: LGColors.bgInput,
  },
  errorText: {
    color: LGColors.error,
    marginTop: 4,
    fontSize: 12,
  },
  priceComparison: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  priceComparisonText: {
    color: LGColors.textMuted,
    fontSize: 13,
  },
  segmentedButtons: {
    marginBottom: 12,
  },
  segmentedButton: {
    backgroundColor: 'transparent',
    borderRadius: 100,
  },
  segmentedButtonActive: {
    backgroundColor: LGColors.primary,
    borderRadius: 100,
  },
  quickDiscountRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 0,
  },
  quickChip: {
    marginHorizontal: 0,
  },
  discountPreview: {
    backgroundColor: LGColors.iridescentBlue,
    padding: 12,
    borderRadius: LGRadius.md,
    gap: 4,
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(144, 224, 239, 0.3)',
  },
  previewText: {
    color: LGColors.textSecondary,
    fontSize: 13,
  },
  applyButton: {
    marginTop: 16,
    borderRadius: LGRadius.pill,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  resetButton: {
    flex: 1,
    borderRadius: LGRadius.pill,
  },
  cancelButton: {
    flex: 1,
    borderRadius: LGRadius.pill,
  },
});
