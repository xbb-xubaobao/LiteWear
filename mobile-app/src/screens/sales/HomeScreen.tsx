import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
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
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCartStore } from '@/hooks/useCartStore';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useDatabase } from '@/db/provider';
import { createOrder } from '@/api/sales';
import { getOperatorName } from '@/config/storage';
import { formatCurrency } from '@/utils/format';
import CartItemCard from '@/components/CartItemCard';
import PriceAdjustModal from '@/components/PriceAdjustModal';
import TouchableGlass from '@/components/TouchableGlass';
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
  const totalAmount = useCartStore((state) => state.totalAmount());
  const discountAmount = useCartStore((state) => state.discountAmount());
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
    (productId: number) => { removeItem(productId); },
    [removeItem]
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
      if (isConnected) {
        await createOrder({
          items: orderItems,
          total_amount: totalAmount,
          discount_amount: discountAmount,
          final_amount: finalAmount,
          created_by: operatorName,
        });
        clearCart();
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
  }, [isEmpty, isConnected, getItemsForSubmission, totalAmount, discountAmount, finalAmount, clearCart]);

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
          <Appbar.Action icon="barcode-scan" onPress={handleNavigateToScan} color={LGColors.primary} />
        </Appbar.Header>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Text style={styles.emptyIconText}>+</Text>
          </View>
          <Text style={styles.emptyTitle}>购物车为空</Text>
          <Text style={styles.emptyText}>点击右上角扫码添加商品</Text>
          <TouchableGlass
            onPress={handleNavigateToScan}
            style={styles.emptyButtonGlass}
          >
            <View style={styles.emptyButtonInner}>
              <IconButton icon="barcode-scan" size={20} iconColor="#FFFFFF" style={styles.emptyButtonIcon} />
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
        <Appbar.Action icon="barcode-scan" onPress={handleNavigateToScan} color={LGColors.primary} />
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
            <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}</Text>
          </View>
          {discountAmount > 0 && (
            <View style={[styles.summaryRow, { marginStart: 5 }]}>
              <Text style={styles.summaryLabel}>优惠金额</Text>
              <Text style={styles.discountValue}>-{formatCurrency(discountAmount)}</Text>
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
                <IconButton icon="tag" size={20} iconColor={LGColors.primary} style={{ margin: 0, padding: 0 }} />
                <Text style={styles.priceAdjustText}>价格调整</Text>
              </View>
            </TouchableGlass>
            <TouchableGlass
              onPress={handleConfirmSubmit}
              style={styles.submitButton}
            >
              <View style={styles.submitInner}>
                <IconButton icon="check-circle" size={20} iconColor="#FFFFFF" style={{ margin: 0, padding: 0 }} />
                <Text style={styles.submitText}>{isSubmitting ? '提交中...' : '提交订单'}</Text>
              </View>
            </TouchableGlass>
          </View>
        </View>
      </View>

      <PriceAdjustModal visible={showPriceModal} onDismiss={() => setShowPriceModal(false)} />

      <Portal>
        <Dialog visible={showConfirmDialog} onDismiss={() => setShowConfirmDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>确认提交订单</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>商品合计: {formatCurrency(totalAmount)}</Text>
            {discountAmount > 0 && <Text style={styles.dialogText}>优惠金额: -{formatCurrency(discountAmount)}</Text>}
            <Text style={styles.dialogFinal}>实收金额: {formatCurrency(finalAmount)}</Text>
            {!isConnected && <Text style={styles.offlineWarning}>当前为离线模式</Text>}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowConfirmDialog(false)} textColor={LGColors.textMuted}>取消</Button>
            <Button mode="contained" onPress={handleSubmitOrder} buttonColor={LGColors.primary} textColor="#FFFFFF">确认</Button>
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
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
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
  emptyTitle: { fontWeight: '800', fontSize: 22, color: LGColors.textPrimary, marginBottom: 8, letterSpacing: -0.3 },
  emptyText: { color: LGColors.textMuted, marginBottom: 24, fontSize: 14 },
  emptyButtonGlass: {
    backgroundColor: LGColors.primary,
    borderRadius: LGRadius.pill,
    ...LGShadows.elevated,
  },
  emptyButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 24,
  },
  emptyButtonIcon: { margin: 0, padding: 0, marginRight: -4 },
  emptyButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, letterSpacing: 0.3 },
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
  discountValue: { fontWeight: '600', color: LGColors.success, fontSize: 15,marginEnd: 5 },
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
    paddingVertical: 6,
    gap: 4,
  },
  priceAdjustText: { color: LGColors.primary, fontWeight: '700', fontSize: 15, marginRight: 10 },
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
    paddingVertical: 6,
    gap: 4,
  },
  submitText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15, marginRight: 10 },
  dialog: { backgroundColor: LGColors.bgCardSolid, borderRadius: LGRadius.lg },
  dialogTitle: { color: LGColors.textPrimary },
  dialogText: { color: LGColors.textSecondary, fontSize: 14, marginBottom: 4 },
  dialogFinal: { marginTop: 8, fontWeight: '800', color: LGColors.primary, fontSize: 18 },
  offlineWarning: { color: LGColors.warning, marginTop: 8, fontSize: 13 },
});
