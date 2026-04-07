import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Alert } from 'react-native';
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

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleRemoveItem = useCallback(
    (productId: number) => {
      removeItem(productId);
    },
    [removeItem]
  );

  const handleQuantityChange = useCallback(
    (productId: number, quantity: number) => {
      updateQuantity(productId, quantity);
    },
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
        // Online: submit to server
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
        setTimeout(() => {
          navigation.goBack();
        }, 1500);
      } else {
        // Offline: save to SQLite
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
        setTimeout(() => {
          navigation.goBack();
        }, 1500);
      }
    } catch (error: any) {
      const message =
        error?.response?.data?.message || error?.message || '订单提交失败';
      setSnackbarMessage(message);
      setSnackbarVisible(true);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    isEmpty,
    isConnected,
    db,
    dbReady,
    getItemsForSubmission,
    totalAmount,
    discountAmount,
    finalAmount,
    clearCart,
    navigation,
  ]);

  const handleConfirmSubmit = () => {
    if (isEmpty) return;
    setShowConfirmDialog(true);
  };

  const handleNavigateToScan = () => {
    navigation.navigate('SalesScan');
  };

  // Empty cart state
  if (isEmpty) {
    return (
      <View style={styles.container}>
        <Appbar.Header>
          <Appbar.BackAction onPress={handleGoBack} />
          <Appbar.Content title="结算" />
        </Appbar.Header>
        <View style={styles.emptyContainer}>
          <Text variant="headlineMedium" style={styles.emptyIcon}>
            🛒
          </Text>
          <Text variant="titleLarge" style={styles.emptyTitle}>
            购物车为空
          </Text>
          <Text variant="bodyMedium" style={styles.emptyText}>
            请先扫码添加商品
          </Text>
          <Button
            mode="contained"
            onPress={handleNavigateToScan}
            style={styles.emptyButton}
            icon="barcode-scan"
          >
            去扫码
          </Button>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <Appbar.Header>
        <Appbar.BackAction onPress={handleGoBack} />
        <Appbar.Content title={`结算 (${items.length}件)`} />
      </Appbar.Header>

      {/* Cart Items List */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.product_id.toString()}
        renderItem={({ item }) => (
          <CartItemCard
            item={item}
            onRemove={handleRemoveItem}
            onQuantityChange={handleQuantityChange}
          />
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Bottom Summary Card */}
      <Card style={styles.summaryCard} elevation={4}>
        <Card.Content>
          <View style={styles.summaryRow}>
            <Text variant="bodyMedium" style={styles.summaryLabel}>
              商品合计
            </Text>
            <Text variant="bodyMedium" style={styles.summaryValue}>
              {formatCurrency(totalAmount)}
            </Text>
          </View>
          {discountAmount > 0 && (
            <View style={styles.summaryRow}>
              <Text variant="bodyMedium" style={styles.summaryLabel}>
                优惠金额
              </Text>
              <Text variant="bodyMedium" style={styles.discountValue}>
                -{formatCurrency(discountAmount)}
              </Text>
            </View>
          )}
          <Divider style={styles.divider} />
          <View style={styles.summaryRow}>
            <Text variant="titleMedium" style={styles.finalLabel}>
              实收金额
            </Text>
            <Text variant="titleLarge" style={styles.finalValue}>
              {formatCurrency(finalAmount)}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <Button
              mode="outlined"
              onPress={() => setShowPriceModal(true)}
              style={styles.priceAdjustButton}
              icon="tag"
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
            >
              提交订单
            </Button>
          </View>
        </Card.Content>
      </Card>

      {/* Price Adjustment Modal */}
      <PriceAdjustModal
        visible={showPriceModal}
        onDismiss={() => setShowPriceModal(false)}
      />

      {/* Confirm Dialog */}
      <Portal>
        <Dialog visible={showConfirmDialog} onDismiss={() => setShowConfirmDialog(false)}>
          <Dialog.Title>确认提交订单</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              商品合计: {formatCurrency(totalAmount)}
            </Text>
            {discountAmount > 0 && (
              <Text variant="bodyMedium">
                优惠金额: -{formatCurrency(discountAmount)}
              </Text>
            )}
            <Text variant="titleMedium" style={styles.dialogFinalAmount}>
              实收金额: {formatCurrency(finalAmount)}
            </Text>
            {!isConnected && (
              <Text variant="bodySmall" style={styles.offlineWarning}>
                ⚠️ 当前为离线模式，订单将保存到本地
              </Text>
            )}
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setShowConfirmDialog(false)}>取消</Button>
            <Button mode="contained" onPress={handleSubmitOrder}>
              确认
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      {/* Snackbar */}
      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
      >
        {snackbarMessage}
      </Snackbar>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  listContent: {
    paddingBottom: 200,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyIcon: {
    marginBottom: 16,
  },
  emptyTitle: {
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyText: {
    color: '#6b7280',
    marginBottom: 24,
  },
  emptyButton: {
    borderRadius: 8,
  },
  summaryCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  summaryLabel: {
    color: '#6b7280',
  },
  summaryValue: {
    fontWeight: '500',
  },
  discountValue: {
    fontWeight: '500',
    color: '#22c55e',
  },
  divider: {
    marginVertical: 8,
  },
  finalLabel: {
    fontWeight: '700',
  },
  finalValue: {
    fontWeight: '700',
    color: '#2563eb',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  priceAdjustButton: {
    flex: 1,
    borderRadius: 8,
  },
  submitButton: {
    flex: 1,
    borderRadius: 8,
  },
  dialogFinalAmount: {
    marginTop: 8,
    fontWeight: '700',
    color: '#2563eb',
  },
  offlineWarning: {
    color: '#f59e0b',
    marginTop: 8,
  },
});
