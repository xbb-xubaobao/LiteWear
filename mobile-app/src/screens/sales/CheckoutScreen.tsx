import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
import {
  Appbar,
  Text,
  Button,
  Portal,
  Snackbar,
  ActivityIndicator,
  Dialog,
} from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCartStore } from '@/hooks/useCartStore';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useDatabase } from '@/db/provider';
import { createOrder } from '@/api/sales';
import { insertOfflineOrder } from '@/db/queries';
import { getOperatorName } from '@/config/storage';
import { formatCurrency } from '@/utils/format';
import CartItemCard from '@/components/CartItemCard';
import PriceAdjustModal from '@/components/PriceAdjustModal';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';

type SalesStackParamList = {
  SalesHome: undefined;
  SalesScan: undefined;
  SalesCheckout: undefined;
};

type SalesCheckoutNavigationProp = NativeStackNavigationProp<SalesStackParamList, 'SalesCheckout'>;

export default function CheckoutScreen() {
  const navigation = useNavigation<SalesCheckoutNavigationProp>();
  const { db, isReady: dbReady } = useDatabase();
  const { isConnected } = useNetworkStatus();

  const items = useCartStore((state) => state.items);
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

  const handleGoBack = () => { navigation.goBack(); };

  const handleRemoveItem = useCallback(
    (productId: number) => { removeItem(productId); },
    [removeItem]
  );

  const handleQuantityChange = useCallback(
    (productId: number, quantity: number) => { updateQuantity(productId, quantity); },
    [updateQuantity]
  );

  const handleSubmitOrder = useCallback(async () => {
    if (isEmpty) return;
    setShowConfirmDialog(false);
    setIsSubmitting(true);

    try {
      const operatorName = await getOperatorName();
      const orderItems = getItemsForSubmission();

      if (isConnected) {
        await createOrder({
          items: orderItems.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal,
            barcode: item.barcode,
          })),
          total_amount: totalAmount,
          discount_amount: discountAmount,
          final_amount: finalAmount,
          created_by: operatorName,
        });
        clearCart();
        setSnackbarMessage('订单提交成功！');
        setSnackbarVisible(true);
        setTimeout(() => { navigation.goBack(); }, 1500);
      } else {
        if (!db || !dbReady) {
          setSnackbarMessage('数据库未就绪，无法保存订单');
          setSnackbarVisible(true);
          setIsSubmitting(false);
          return;
        }
        await insertOfflineOrder(db, {
          items: orderItems.map((item) => ({
            product_id: item.product_id,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal,
            barcode: item.barcode,
          })),
          total_amount: totalAmount,
          discount_amount: discountAmount,
          final_amount: finalAmount,
          created_by: operatorName,
        });
        clearCart();
        setSnackbarMessage('已保存到本地，待网络恢复后同步');
        setSnackbarVisible(true);
        setTimeout(() => { navigation.goBack(); }, 1500);
      }
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || '订单提交失败';
      setSnackbarMessage(message);
      setSnackbarVisible(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [isEmpty, isConnected, db, dbReady, getItemsForSubmission, totalAmount, discountAmount, finalAmount, clearCart, navigation]);

  const handleConfirmSubmit = () => {
    if (isEmpty) return;
    setShowConfirmDialog(true);
  };

  const handleNavigateToScan = () => {
    navigation.navigate('SalesScan');
  };

  if (isEmpty) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={handleGoBack} color={LGColors.textPrimary} />
          <Appbar.Content title="结算" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconCircle}>
            <Text style={styles.emptyIconText}>+</Text>
          </View>
          <Text style={styles.emptyTitle}>购物车为空</Text>
          <Text style={styles.emptyText}>请先扫码添加商品</Text>
          <Button
            mode="contained"
            onPress={handleNavigateToScan}
            style={styles.emptyButton}
            icon="barcode-scan"
            buttonColor={LGColors.primary}
            textColor="#FFFFFF"
          >
            去扫码
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={handleGoBack} color={LGColors.textPrimary} />
        <Appbar.Content title={`结算 (${items.length}件)`} titleStyle={styles.headerTitle} />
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
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>商品合计</Text>
            <Text style={styles.summaryValue}>{formatCurrency(totalAmount)}</Text>
          </View>
          {discountAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>优惠金额</Text>
              <Text style={styles.discountValue}>-{formatCurrency(discountAmount)}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text style={styles.finalLabel}>实收金额</Text>
            <Text style={styles.finalValue}>{formatCurrency(finalAmount)}</Text>
          </View>

          <View style={styles.actionButtons}>
            <Button
              mode="outlined"
              onPress={() => setShowPriceModal(true)}
              style={styles.priceAdjustButton}
              icon="tag"
              textColor={LGColors.primary}
            >
              价格调整
            </Button>
            <Button
              mode="contained"
              onPress={handleConfirmSubmit}
              style={styles.submitButton}
              icon="check-circle"
              loading={isSubmitting}
              disabled={isSubmitting}
              buttonColor={LGColors.primary}
              textColor="#FFFFFF"
            >
              提交订单
            </Button>
          </View>
        </View>
      </View>

      <PriceAdjustModal visible={showPriceModal} onDismiss={() => setShowPriceModal(false)} />

      <Portal>
        <Dialog visible={showConfirmDialog} onDismiss={() => setShowConfirmDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>确认提交订单</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>商品合计: {formatCurrency(totalAmount)}</Text>
            {discountAmount > 0 && (
              <Text style={styles.dialogText}>优惠金额: -{formatCurrency(discountAmount)}</Text>
            )}
            <Text style={styles.dialogFinal}>实收金额: {formatCurrency(finalAmount)}</Text>
            {!isConnected && (
              <Text style={styles.offlineWarning}>当前为离线模式，订单将保存到本地</Text>
            )}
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
  headerTitle: { color: LGColors.textPrimary, fontWeight: '800', letterSpacing: -0.3 },
  listContent: { paddingBottom: 220 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyIconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: LGColors.iridescentPurple,
    borderWidth: 2, borderColor: LGColors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  emptyIconText: { fontSize: 32, color: LGColors.primary, fontWeight: '900' },
  emptyTitle: { fontWeight: '800', fontSize: 22, color: LGColors.textPrimary, marginBottom: 8, letterSpacing: -0.3 },
  emptyText: { color: LGColors.textMuted, marginBottom: 24, fontSize: 14 },
  emptyButton: { borderRadius: LGRadius.pill },
  summaryCard: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    backgroundColor: LGColors.bgCard,
    borderWidth: 1, borderBottomWidth: 0,
    borderColor: LGColors.glassBorder,
    paddingBottom: 16, ...LGShadows.card, overflow: 'hidden',
  },
  summaryCardHighlight: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 1, backgroundColor: LGColors.glassHighlight,
  },
  summaryContent: { padding: 16, paddingTop: 12 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  summaryLabel: { color: LGColors.textMuted, fontSize: 14 },
  summaryValue: { fontWeight: '600', color: LGColors.textPrimary, fontSize: 14 },
  discountValue: { fontWeight: '600', color: LGColors.success, fontSize: 14 },
  divider: { marginVertical: 8, height: 1, backgroundColor: LGColors.borderSubtle },
  finalLabel: { fontWeight: '800', color: LGColors.textPrimary, fontSize: 16, letterSpacing: -0.2 },
  finalValue: { fontWeight: '800', color: LGColors.primary, fontSize: 26, letterSpacing: -0.5 },
  actionButtons: { flexDirection: 'row', gap: 12, marginTop: 12 },
  priceAdjustButton: {
    flex: 1, borderRadius: LGRadius.pill,
    borderColor: LGColors.primary, borderWidth: 1.5,
  },
  submitButton: { flex: 1, borderRadius: LGRadius.pill },
  dialog: { backgroundColor: LGColors.bgCardSolid, borderRadius: LGRadius.lg },
  dialogTitle: { color: LGColors.textPrimary },
  dialogText: { color: LGColors.textSecondary, fontSize: 14, marginBottom: 4 },
  dialogFinal: { marginTop: 8, fontWeight: '800', color: LGColors.primary, fontSize: 18 },
  offlineWarning: { color: LGColors.warning, marginTop: 8, fontSize: 13 },
});
