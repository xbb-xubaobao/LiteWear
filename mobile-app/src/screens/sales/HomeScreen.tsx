import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, ScrollView } from 'react-native';
import {
  Appbar,
  Text,
  Button,
  Card,
  Divider,
  Portal,
  Snackbar,
  ActivityIndicator,
  Dialog,
  IconButton,
  TextInput,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCartStore } from '@/hooks/useCartStore';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useDatabase } from '@/db/provider';
import { createOrder } from '@/api/sales';
import { getOperatorName } from '@/config/storage';
import { formatCurrency } from '@/utils/format';
import { getPaymentStatusConfig, getOrderStatusConfig, paymentStatusDialogOptions, orderStatusDialogOptions } from '@/utils/statusConfig';
import type { PaymentStatus, OrderStatus } from '@/types/order';
import CartItemCard from '@/components/CartItemCard';
import PriceAdjustModal from '@/components/PriceAdjustModal';
import TouchableGlass from '@/components/TouchableGlass';
import LGIcon from '@/components/LGIcon';
import * as SQLite from 'expo-sqlite';
import { LGColors, LGRadius, LGTypography, LGShadows } from '@/theme/liquidGlass';

type SalesStackParamList = {
  SalesHome: undefined;
  SalesScan: undefined;
};

type SalesHomeNavigationProp = NativeStackNavigationProp<SalesStackParamList, 'SalesHome'>;

const CART_TABLE = `
  CREATE TABLE IF NOT EXISTS cart_items (
    product_id INTEGER PRIMARY KEY,
    product_name TEXT NOT NULL,
    barcode TEXT NOT NULL,
    style_no TEXT,
    size TEXT,
    color TEXT,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL,
    original_price REAL NOT NULL,
    subtotal REAL NOT NULL,
    stock_quantity INTEGER NOT NULL DEFAULT 0
  )
`;

async function initCartTable(db: SQLite.SQLiteDatabase) {
  await db.execAsync(CART_TABLE);
  try {
    await db.execAsync('ALTER TABLE cart_items ADD COLUMN stock_quantity INTEGER NOT NULL DEFAULT 0');
  } catch (e) {
  }
}

async function loadCartFromDb(db: SQLite.SQLiteDatabase) {
  const rows = await db.getAllAsync<any>('SELECT * FROM cart_items');
  return rows || [];
}

async function saveCartToDb(db: SQLite.SQLiteDatabase, items: any[]) {
  await db.execAsync('DELETE FROM cart_items');
  for (const item of items) {
    await db.runAsync(
      'INSERT OR REPLACE INTO cart_items (product_id, product_name, barcode, style_no, size, color, quantity, unit_price, original_price, subtotal, stock_quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      item.product_id,
      item.name || item.product_name,
      item.barcode,
      item.style_no,
      item.size,
      item.color,
      item.quantity,
      item.unit_price,
      item.original_price,
      item.subtotal,
      item.stock_quantity || 0
    );
  }
}

export default function HomeScreen() {
  const navigation = useNavigation<SalesHomeNavigationProp>();
  const { db, isReady: dbReady } = useDatabase();
  const { isConnected } = useNetworkStatus();

  const items = useCartStore((state) => state.items);
  const addItem = useCartStore((state) => state.addItem);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const setDiscount = useCartStore((state) => state.setDiscount);
  const totalAmount = useCartStore((state) => state.totalAmount());
  const originalTotalAmount = useCartStore((state) => state.originalTotalAmount());
  const totalDiscount = useCartStore((state) => state.totalDiscount());
  const finalAmount = useCartStore((state) => state.finalAmount());
  const itemCount = useCartStore((state) => state.itemCount());
  const isEmpty = useCartStore((state) => state.isEmpty());
  const getItemsForSubmission = useCartStore((state) => state.getItemsForSubmission);
  const clearCart = useCartStore((state) => state.clearCart);

  const [showPriceModal, setShowPriceModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [cartLoading, setCartLoading] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [expressNo, setExpressNo] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [remarks, setRemarks] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('paid');
  const [orderStatus, setOrderStatus] = useState<OrderStatus>('confirmed');

  useEffect(() => {
    async function restoreCart() {
      if (db && dbReady) {
        try {
          await initCartTable(db);
          const savedItems = await loadCartFromDb(db);
          if (savedItems.length > 0) {
            for (const item of savedItems) {
              addItem({
                id: item.product_id,
                name: item.product_name,
                barcode: item.barcode,
                style_no: item.style_no,
                size: item.size,
                color: item.color,
                sale_price: item.unit_price,
                stock_quantity: item.stock_quantity || 0,
              } as any, item.quantity);
            }
          }
        } catch (e) {
          console.error('Failed to restore cart:', e);
        }
      }
      setCartLoading(false);
    }
    restoreCart();
  }, [db, dbReady]);

  useEffect(() => {
    if (db && dbReady && !cartLoading) {
      saveCartToDb(db, items).catch(console.error);
    }
  }, [items, db, dbReady, cartLoading]);

  const handleRemoveItem = useCallback(
    (productId: number) => {
      const currentItems = items;
      removeItem(productId);
      if (currentItems.length === 1) {
        setDiscount('none', 0);
      }
    },
    [removeItem, setDiscount, items]
  );

  const handleQuantityChange = useCallback(
    (productId: number, quantity: number) => { updateQuantity(productId, quantity); },
    [updateQuantity]
  );

  const handleNavigateToScan = () => {
    navigation.navigate('SalesScan');
  };

  const handleSubmitOrder = useCallback(async () => {
    if (isEmpty) return;
    setShowConfirmDialog(false);
    setIsSubmitting(true);
    try {
      const operatorName = await getOperatorName();
      const orderItems = getItemsForSubmission();
      const priceAdjustments = useCartStore.getState().getPriceAdjustments();
      if (isConnected) {
        await createOrder({
          items: orderItems,
          total_amount: originalTotalAmount,
          discount_amount: totalDiscount,
          final_amount: finalAmount,
          price_adjustments: priceAdjustments,
          created_by: operatorName,
          customer_name: customerName,
          express_no: expressNo,
          contact_phone: contactPhone,
          remarks: remarks,
          payment_status: paymentStatus,
          order_status: orderStatus,
        });
        clearCart();
        setCustomerName('');
        setExpressNo('');
        setContactPhone('');
        setRemarks('');
        setPaymentStatus('paid');
        setOrderStatus('confirmed');
        setSnackbarMessage('订单提交成功！');
        setSnackbarVisible(true);
      } else {
        setSnackbarMessage('离线模式暂不支持保存订单');
        setSnackbarVisible(true);
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || '订单提交失败';
      setSnackbarMessage(message);
      setSnackbarVisible(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [isEmpty, isConnected, getItemsForSubmission, originalTotalAmount, totalDiscount, finalAmount, clearCart, customerName, expressNo, contactPhone, remarks, paymentStatus, orderStatus]);

  const handleConfirmSubmit = () => {
    if (isEmpty) return;
    setShowConfirmDialog(true);
  };

  if (cartLoading) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.Content title="销售收银" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color={LGColors.primary} />
          <Text style={styles.loadingText}>加载中...</Text>
        </View>
      </View>
    );
  }

  if (isEmpty) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.Content title="销售收银" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.emptyContainer}>
          <LGIcon name="cart-plus-empty" size={40} color={LGColors.primary} />
          <Text style={styles.emptyTitle}>购物车为空</Text>
          <TouchableGlass
            onPress={handleNavigateToScan}
            style={styles.emptyButtonGlass}
          >
            <View style={styles.emptyButtonInner}>
              <LGIcon name="barcode-scan" size={26} color="#FFFFFF" />
              <Text style={styles.emptyButtonText}>去扫码</Text>
            </View>
          </TouchableGlass>
        </View>
        <Snackbar visible={snackbarVisible} onDismiss={() => setSnackbarVisible(false)} duration={3000}>
          {snackbarMessage}
        </Snackbar>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.Content title={`结算 (${itemCount}件)`} titleStyle={styles.headerTitle} />
        <TouchableGlass onPress={handleNavigateToScan} style={styles.appbarAction}>
          <LGIcon name="barcode-scan" size={36} color={LGColors.primary} />
        </TouchableGlass>
      </Appbar.Header>

      <FlatList
        data={items}
        keyExtractor={(item) => item.product_id.toString()}
        renderItem={({ item }) => (
          <CartItemCard item={item} onRemove={handleRemoveItem} onQuantityChange={handleQuantityChange} />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      <View style={styles.summaryCard}>
        <View style={styles.summaryCardHighlight} />
        <View style={styles.summaryContent}>
          <View style={[styles.summaryRow, { marginStart: 5 }]}>
            <Text style={styles.summaryLabel}>商品合计</Text>
            <Text style={styles.summaryValue}>{formatCurrency(originalTotalAmount)}</Text>
          </View>
          {totalDiscount != 0 && (
            <View style={[styles.summaryRow, { marginStart: 5 }]}>
              <Text style={styles.summaryLabel}>优惠金额</Text>
              <Text style={styles.discountValue}>
                {totalDiscount < 0 ? '+' : '-'}{formatCurrency(Math.abs(totalDiscount))}
              </Text>
            </View>
          )}
          <Divider style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.finalLabel}>实收金额</Text>
            <Text style={styles.finalValue}>{formatCurrency(finalAmount)}</Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableGlass
              onPress={() => setShowPriceModal(true)}
              style={styles.priceAdjustButton}
            >
              <View style={styles.priceAdjustInner}>
                <LGIcon name="tag" size={22} color={LGColors.primary} />
                <Text style={styles.priceAdjustText}>价格调整</Text>
              </View>
            </TouchableGlass>
            <TouchableGlass
              onPress={handleConfirmSubmit}
              style={styles.submitButton}
            >
              <View style={styles.submitInner}>
                <LGIcon name="check-circle" size={22} color="#FFFFFF" />
                <Text style={styles.submitText}>{isSubmitting ? '提交中...' : '提交订单'}</Text>
              </View>
            </TouchableGlass>
          </View>
        </View>
      </View>

      <PriceAdjustModal visible={showPriceModal} onDismiss={() => setShowPriceModal(false)} />

      <Portal>
        <Dialog visible={showConfirmDialog} onDismiss={() => setShowConfirmDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>提交订单</Dialog.Title>
          <Dialog.Content>
            <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.inputRow}>
              <TextInput
                label="客户名"
                value={customerName}
                onChangeText={setCustomerName}
                style={styles.inputHalf}
                mode="outlined"
                outlineColor={LGColors.borderSubtle}
                activeOutlineColor={LGColors.primary}
              />
              <TextInput
                label="联系方式"
                value={contactPhone}
                onChangeText={setContactPhone}
                keyboardType="phone-pad"
                style={styles.inputHalf}
                mode="outlined"
                outlineColor={LGColors.borderSubtle}
                activeOutlineColor={LGColors.primary}
              />
            </View>
            <TextInput
              label="快递单号"
              value={expressNo}
              onChangeText={setExpressNo}
              style={styles.inputFull}
              mode="outlined"
              outlineColor={LGColors.borderSubtle}
              activeOutlineColor={LGColors.primary}
            />
            <TextInput
              label="备注"
              value={remarks}
              onChangeText={setRemarks}
              multiline
              numberOfLines={3}
              style={styles.remarksInput}
              mode="outlined"
              outlineColor={LGColors.borderSubtle}
              activeOutlineColor={LGColors.primary}
            />
            <View style={{marginTop: 6}}>
              <Text style={styles.statusLabel}>支付状态</Text>
              <View style={styles.statusOptions}>
                {paymentStatusDialogOptions.map((option) => {
                  const config = getPaymentStatusConfig(option.value);
                  const isActive = paymentStatus === option.value;
                  return (
                    <TouchableGlass
                      key={option.value}
                      onPress={() => setPaymentStatus(option.value)}
                      style={[
                        styles.statusOption,
                        isActive ? { backgroundColor: config.bg, borderColor: config.color } : {},
                      ]}
                    >
                      <Text style={[styles.statusOptionText, isActive ? { color: config.color } : {}]}>
                        {option.label}
                      </Text>
                    </TouchableGlass>
                  );
                })}
              </View>
            </View>
            <View style={styles.statusSection}>
              <Text style={styles.statusLabel}>订单状态</Text>
              <View style={styles.statusOptions}>
                {orderStatusDialogOptions.map((option) => {
                  const config = getOrderStatusConfig(option.value);
                  const isActive = orderStatus === option.value;
                  return (
                    <TouchableGlass
                      key={option.value}
                      onPress={() => setOrderStatus(option.value)}
                      style={[
                        styles.statusOption,
                        isActive ? { backgroundColor: config.bg, borderColor: config.color } : {},
                      ]}
                    >
                      <Text style={[styles.statusOptionText, isActive ? { color: config.color } : {}]}>
                        {option.label}
                      </Text>
                    </TouchableGlass>
                  );
                })}
              </View>
            </View>
            <Divider style={styles.dialogDivider} />
            <Text style={styles.dialogText}>商品合计: {formatCurrency(originalTotalAmount)}</Text>
            {totalDiscount != 0 && <Text style={[styles.dialogText, { color: LGColors.error}]}>优惠金额: {totalDiscount < 0 ? '+' : '-'}{formatCurrency(Math.abs(totalDiscount))}</Text>}
            <View style={styles.dialogFinalRow}>
              <Text style={styles.dialogFinalLabel}>实收金额: </Text>
              <Text style={styles.dialogFinalValue}>{formatCurrency(finalAmount)}</Text>
            </View>
            {!isConnected && <Text style={styles.offlineWarning}>当前为离线模式</Text>}
            </ScrollView>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowConfirmDialog(false)} textColor={LGColors.textMuted} labelStyle={{ marginHorizontal: 10 }}>取消</Button>
            <Button 
              mode="contained" 
              onPress={handleSubmitOrder} 
              buttonColor={LGColors.primary} 
              textColor={LGColors.white} 
              labelStyle={{ marginHorizontal: 25, fontWeight: '700'}}
              >确认</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar visible={snackbarVisible} onDismiss={() => setSnackbarVisible(false)} duration={3000}>
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: LGColors.bgBase },
  header: {
    backgroundColor: LGColors.bgCardSolid,
    borderBottomWidth: 1,
    borderBottomColor: LGColors.borderSubtle,
    elevation: 0,
  },
  headerTitle: {
    color: LGColors.textPrimary,
    fontWeight: '700',
    fontSize: 18,
    letterSpacing: 0.5,
  },
  listContent: { paddingTop: 7, paddingBottom: 220 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingTop: 50 },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: LGColors.iridescentPurple,
    borderWidth: 2,
    borderColor: LGColors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyIconText: { fontSize: 32, color: LGColors.primary, fontWeight: '900' },
  loadingText: { marginTop: 16, color: LGColors.textMuted, fontSize: 14 },
  emptyTitle: { fontWeight: '800', fontSize: 22, color: LGColors.textPrimary, marginBottom: 20, marginTop: 16, letterSpacing: -0.3 },
  emptyText: { color: LGColors.textMuted, marginBottom: 24, fontSize: 14 },
  emptyButtonGlass: {
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.pill,
    ...LGShadows.elevated,
  },
  emptyButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 24,
  },
  emptyButtonIcon: { margin: 0, padding: 0, marginRight: 0 },
  emptyButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 16, letterSpacing: 0.3, marginStart: 8, marginEnd: 6 },
  appbarAction: {
    padding: 8,
    marginRight: 4,
    borderRadius: LGRadius.md,
  },
  summaryCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: LGColors.bgCard,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: LGColors.glassBorder,
    paddingBottom: 0,
    ...LGShadows.card,
    overflow: 'hidden',
  },
  summaryCardHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: LGColors.glassHighlight,
  },
  summaryContent: { padding: 16, paddingTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 3 },
  summaryLabel: { color: LGColors.textMuted, fontSize: 14 },
  summaryValue: { fontWeight: '600', color: LGColors.textPrimary, fontSize: 15,marginEnd: 5 },
  discountValue: { fontWeight: '600', color: LGColors.error, fontSize: 15,marginEnd: 5 },
  divider: { height: 1, marginVertical: 5, backgroundColor: '#ECECEC' },
  finalLabel: { fontWeight: '800', color: LGColors.textPrimary, fontSize: 16, letterSpacing: -0.2 },
  finalValue: { fontWeight: '800', color: LGColors.primary, fontSize: 26, letterSpacing: -0.5 },
  actionButtons: { flexDirection: 'row', gap: 12, marginTop: 8 },
  priceAdjustButton: {
    flex: 1,
    backgroundColor: LGColors.iridescentPurple,
    borderRadius: LGRadius.pill,
    borderWidth: 1.5,
    borderColor: LGColors.primaryLight,
  },
  priceAdjustInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  priceAdjustText: { color: LGColors.primary, fontWeight: '700', fontSize: 15, marginEnd: 6,marginStart: 4 },
  submitButton: {
    flex: 1,
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.pill,
     borderWidth: 1.5,
    borderColor: LGColors.primary,
    ...LGShadows.elevated,
  },
  submitInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
  },
  submitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, marginEnd: 6,marginStart: 4 },
  dialog: { backgroundColor: LGColors.bgCardSolid, borderRadius: LGRadius.lg },
  dialogTitle: { color: LGColors.textPrimary },
  dialogText: { color: LGColors.textSecondary, fontSize: 15, marginBottom: 1 },
  dialogFinalLabel: { color: LGColors.primary, fontSize: 18, fontWeight: '800', },
  dialogFinalValue: { fontWeight: '800', color: LGColors.primary, fontSize: 24 },
  dialogFinalRow: { flexDirection: 'row', alignItems: 'center', marginTop: 0 },
  offlineWarning: { color: LGColors.warning, marginTop: 8, fontSize: 13 },
  inputRow: { flexDirection: 'row', gap: 8, marginBottom: 0 },
  inputHalf: { flex: 1, backgroundColor: LGColors.white },
  inputFull: { flex: 1, backgroundColor: LGColors.bgCard, marginTop: 4 },
  remarksInput: { flex: 1, backgroundColor: LGColors.bgCard, marginTop: 4, minHeight: 80 },
  statusSection: {
    marginTop: 8,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: LGColors.textSecondary,
    marginBottom: 5,
    marginStart: 5,
  },
  statusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginHorizontal: 2,
  },
  statusOption: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: LGColors.border,
    backgroundColor: LGColors.bgSurface,
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: LGColors.textSecondary,
  },
  dialogDivider: { height: 1, marginVertical: 12, backgroundColor: LGColors.borderSubtle },
});
