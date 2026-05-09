import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import SwipeableRow from '@/components/SwipeableRow';
import {
  Appbar,
  Text,
  Card,
  Divider,
  Chip,
  ActivityIndicator,
  Button,
  Dialog,
  Portal,
  Snackbar,
} from 'react-native-paper';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import type { OrdersStackParamList } from '@/navigation/types';
import { getOrderDetail, updateOrderInfo, cancelOrder, removeOrderDetail } from '@/api/sales';
import { useDatabase } from '@/db/provider';
import { getAllOfflineOrders, parseOfflineOrder } from '@/db/queries';
import { formatCurrency, formatDateTime } from '@/utils/format';
import { getPaymentStatusConfig, getOrderStatusConfig, paymentStatusOptions, orderStatusOptions } from '@/utils/statusConfig';
import type { Order, OrderItem, PriceAdjustment, PaymentStatus, OrderStatus } from '@/types/order';
import { LGColors, LGRadius, LGShadows } from '@/theme/liquidGlass';
import LGIcon from '@/components/LGIcon';

type OrderDetailRouteProp = RouteProp<OrdersStackParamList, 'OrderDetail'>;

export default function OrderDetailScreen() {
  const route = useRoute<OrderDetailRouteProp>();
  const navigation = useNavigation<NativeStackNavigationProp<OrdersStackParamList>>();
  const { orderId } = route.params;
  const { db, isReady: dbReady } = useDatabase();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [refundTarget, setRefundTarget] = useState<OrderItem | null>(null);
  const [refunding, setRefunding] = useState(false);
  const [editForm, setEditForm] = useState({
    customer_name: '',
    contact_phone: '',
    express_no: '',
    remarks: '',
    payment_status: 'paid' as PaymentStatus,
    order_status: 'confirmed' as OrderStatus,
  });

  useEffect(() => {
    loadOrderDetail();
  }, [orderId]);

  const loadOrderDetail = async () => {
    setLoading(true);
    setError(null);

    try {
      try {
        const data = await getOrderDetail(orderId);
        setOrder(data);
        setEditForm({
          customer_name: data.customer_name || '',
          contact_phone: data.contact_phone || '',
          express_no: data.express_no || '',
          remarks: data.remarks || '',
          payment_status: data.payment_status || 'paid',
          order_status: data.order_status || 'confirmed',
        });
        setLoading(false);
        return;
      } catch (apiError) {
        if (dbReady && db) {
          const offlineOrders = await getAllOfflineOrders(db);
          const matched = offlineOrders.find(
            (o) => o.order_no && parseInt(o.order_no.replace(/\D/g, ''), 10) === orderId
          );
          if (matched) {
            const parsed = parseOfflineOrder(matched);
            setOrder(parsed);
            setEditForm({
              customer_name: parsed.customer_name || '',
              contact_phone: parsed.contact_phone || '',
              express_no: parsed.express_no || '',
              remarks: parsed.remarks || '',
              payment_status: parsed.payment_status || 'paid',
              order_status: parsed.order_status || 'confirmed',
            });
            setLoading(false);
            return;
          }
        }
        throw apiError;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载订单详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!order) return;
    setSaving(true);
    try {
      const updated = await updateOrderInfo(order.id!, editForm);
      setOrder(updated);
      setIsEditing(false);
      setSnackbarMessage('订单信息已更新');
      setSnackbarVisible(true);
    } catch (err) {
      setSnackbarMessage(err instanceof Error ? err.message : '更新订单信息失败');
      setSnackbarVisible(true);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelEdit = () => {
    if (order) {
      setEditForm({
        customer_name: order.customer_name || '',
        contact_phone: order.contact_phone || '',
        express_no: order.express_no || '',
        remarks: order.remarks || '',
        payment_status: order.payment_status || 'paid',
        order_status: order.order_status || 'confirmed',
      });
    }
    setIsEditing(false);
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await cancelOrder(order.id!);
      setShowCancelDialog(false);
      setSnackbarMessage('订单已退单删除，商品恢复库存');
      setSnackbarVisible(true);
      setTimeout(() => navigation.goBack(), 1500);
    } catch (err) {
      setSnackbarMessage(err instanceof Error ? err.message : '退单失败');
      setSnackbarVisible(true);
    } finally {
      setCancelling(false);
    }
  };

  const handleRemoveDetail = async () => {
    if (!order || !refundTarget || !refundTarget.id) return;
    setRefunding(true);
    try {
      const result = await removeOrderDetail(order.id!, refundTarget.id);
      setShowRefundDialog(false);
      setRefundTarget(null);
      if (result.order_deleted) {
        setSnackbarMessage('商品已退款，订单已自动删除');
        setSnackbarVisible(true);
        setTimeout(() => navigation.goBack(), 1500);
      } else {
        setOrder(result.order!);
        setSnackbarMessage('商品已退款');
        setSnackbarVisible(true);
      }
    } catch (err) {
      setSnackbarMessage(err instanceof Error ? err.message : '退款失败');
      setSnackbarVisible(true);
    } finally {
      setRefunding(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={() => navigation.goBack()} color={LGColors.textPrimary} />
          <Appbar.Content title="订单详情" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.loadingContainer}>
          <View style={styles.loadingIconWrapper}>
            <LGIcon name="receipt-long" size={48} color={LGColors.primary} />
          </View>
          <ActivityIndicator size="large" color={LGColors.primary} style={styles.spinner} />
          <Text style={styles.loadingText}>正在加载订单详情...</Text>
        </View>
      </View>
    );
  }

  if (error || !order) {
    return (
      <View style={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.BackAction onPress={() => navigation.goBack()} color={LGColors.textPrimary} />
          <Appbar.Content title="订单详情" titleStyle={styles.headerTitle} />
        </Appbar.Header>
        <View style={styles.errorContainer}>
          <View style={styles.errorIconWrapper}>
            <LGIcon name="warning" size={40} color={LGColors.error} />
          </View>
          <Text style={styles.errorTitle}>加载失败</Text>
          <Text style={styles.errorText}>{error || '订单不存在'}</Text>
          <View style={styles.errorAction}>
            <Text style={styles.errorActionText} onPress={loadOrderDetail}>点击重试</Text>
          </View>
        </View>
      </View>
    );
  }

  const paymentStatusConfig = getPaymentStatusConfig(order.payment_status);
  const orderStatusConfig = getOrderStatusConfig(order.order_status);

  const itemsSubtotal = order.items?.reduce(
    (sum, item) => sum + item.subtotal,
    0
  ) || 0;

  const totalQuantity = order.items?.reduce(
    (sum, item) => sum + (item.quantity || 0),
    0
  ) || 0;

  return (
    <View style={styles.container}>
      <Appbar.Header style={styles.header}>
        <Appbar.BackAction onPress={() => isEditing ? handleCancelEdit() : navigation.goBack()} color={LGColors.textPrimary} />
        <Appbar.Content
          title={isEditing ? '编辑订单' : (order.order_no || '订单详情')}
          subtitle={isEditing ? undefined : (order.created_at ? formatDateTime(order.created_at) : undefined)}
          titleStyle={styles.headerTitle}
          subtitleStyle={styles.headerSubtitle}
        />
        {isEditing ? (
          <Appbar.Action
            icon="check"
            onPress={handleSave}
            disabled={saving}
            color={LGColors.primary}
          />
        ) : (
          <Appbar.Action
            icon="pencil"
            onPress={() => setIsEditing(true)}
            color={LGColors.primary}
          />
        )}
      </Appbar.Header>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <LGIcon name="receipt-long" size={18} color={LGColors.primary} style={styles.cardHeaderIcon} />
            <Text style={styles.sectionTitle}>订单信息</Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrapper}>
              <LGIcon name="hash" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>订单号</Text>
            </View>
            <Text style={styles.infoValue}>{order.order_no || '-'}</Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrapper}>
              <LGIcon name="calendar-clock" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>下单时间</Text>
            </View>
            <Text style={styles.infoValue}>
              {order.created_at ? formatDateTime(order.created_at) : '-'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrapper}>
              <LGIcon name="person" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>客户名</Text>
            </View>
            {isEditing ? (
              <TextInput
                style={styles.editInput}
                value={editForm.customer_name}
                onChangeText={(text) => setEditForm({ ...editForm, customer_name: text })}
                placeholder="请输入客户名"
                placeholderTextColor={LGColors.textMuted}
              />
            ) : (
              <Text style={styles.infoValue}>{order.customer_name || '-'}</Text>
            )}
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrapper}>
              <LGIcon name="phone" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>联系方式</Text>
            </View>
            {isEditing ? (
              <TextInput
                style={styles.editInput}
                value={editForm.contact_phone}
                onChangeText={(text) => setEditForm({ ...editForm, contact_phone: text })}
                placeholder="请输入联系方式"
                placeholderTextColor={LGColors.textMuted}
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={styles.infoValue}>{order.contact_phone || '-'}</Text>
            )}
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrapper}>
              <LGIcon name="package" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>快递单号</Text>
            </View>
            {isEditing ? (
              <TextInput
                style={styles.editInput}
                value={editForm.express_no}
                onChangeText={(text) => setEditForm({ ...editForm, express_no: text })}
                placeholder="请输入快递单号"
                placeholderTextColor={LGColors.textMuted}
              />
            ) : (
              <Text style={styles.infoValue}>{order.express_no || '-'}</Text>
            )}
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoLabelWrapper}>
              <LGIcon name="information" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>备注</Text>
            </View>
            {isEditing ? (
              <TextInput
                style={[styles.editInput, styles.editInputMultiline]}
                value={editForm.remarks}
                onChangeText={(text) => setEditForm({ ...editForm, remarks: text })}
                placeholder="请输入备注"
                placeholderTextColor={LGColors.textMuted}
                multiline
                numberOfLines={2}
              />
            ) : (
              <Text style={styles.infoValue} numberOfLines={2}>
                {order.remarks || '-'}
              </Text>
            )}
          </View>

          {order.created_by && (
            <View style={styles.infoRow}>
              <View style={styles.infoLabelWrapper}>
                <LGIcon name="user" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
                <Text style={styles.infoLabel}>创建人</Text>
              </View>
              <Text style={styles.infoValue}>{order.created_by}</Text>
            </View>
          )}

          <View style={[styles.infoRow, {alignItems: 'flex-start'}]}>
            <View style={[styles.infoLabelWrapper, {marginTop: 3}]}>
              <LGIcon name="payment" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>支付状态</Text>
            </View>
            {isEditing ? (
              <View style={styles.statusSelectRow}>
                {paymentStatusOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.statusSelectBtn,
                      editForm.payment_status === option.value && { backgroundColor: getPaymentStatusConfig(option.value).bg, borderColor: getPaymentStatusConfig(option.value).color },
                    ]}
                    onPress={() => setEditForm({ ...editForm, payment_status: option.value })}
                  >
                    <Text style={[styles.statusSelectText, editForm.payment_status === option.value && { color: getPaymentStatusConfig(option.value).color }]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={[styles.statusChip, { backgroundColor: paymentStatusConfig.bg }]}>
                <Text style={[styles.statusText, { color: paymentStatusConfig.color }]}>
                  {paymentStatusConfig.label}
                </Text>
              </View>
            )}
          </View>

          <View style={[styles.infoRow,{alignItems: 'flex-start', marginBottom: -8}]}>
            <View style={[styles.infoLabelWrapper, {marginTop: 3}]}>
              <LGIcon name="clipboard-check" size={14} color={LGColors.textMuted} style={styles.infoLabelIcon} />
              <Text style={styles.infoLabel}>订单状态</Text>
            </View>
            {isEditing ? (
              <View style={styles.statusSelectRow}>
                {orderStatusOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.statusSelectBtn,
                      editForm.order_status === option.value && { backgroundColor: getOrderStatusConfig(option.value).bg, borderColor: getOrderStatusConfig(option.value).color },
                    ]}
                    onPress={() => setEditForm({ ...editForm, order_status: option.value })}
                  >
                    <Text style={[styles.statusSelectText, editForm.order_status === option.value && { color: getOrderStatusConfig(option.value).color }]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={[styles.statusChip, { backgroundColor: orderStatusConfig.bg }]}>
                <Text style={[styles.statusText, { color: orderStatusConfig.color }]}>
                  {orderStatusConfig.label}
                </Text>
              </View>
            )}
          </View>
        </View>

        <View style={[styles.card, { paddingBottom: 6 }]}>
          <View style={styles.cardHeader}>
            <LGIcon name="shopping-bag" size={18} color={LGColors.secondary} style={styles.cardHeaderIcon} />
            <Text style={styles.sectionTitle}>
              商品明细 ({totalQuantity} 件)
            </Text>
          </View>
          <Divider style={[styles.divider, { marginBottom: 5 }]} />

          {order.items?.map((item, index) => {
            const canSwipe = !isEditing && !!order.id && order.order_status !== 'cancelled' && order.payment_status !== 'refunded';
            const itemContent = (
              <View style={styles.itemRow}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.product_name || item.barcode}
                  </Text>
                  <Text style={styles.itemBarcode} numberOfLines={1}>
                    {item.barcode}
                  </Text>
                  {(item.style_no || item.size || item.color) && (
                    <View style={styles.itemChips}>
                      {item.style_no && (
                        <View style={[styles.itemChip, styles.itemChipStyle]}>
                          <Text style={[styles.itemChipText, styles.itemChipTextStyle]}>{item.style_no}</Text>
                        </View>
                      )}
                      {item.size && (
                        <View style={[styles.itemChip, styles.itemChipSize]}>
                          <Text style={[styles.itemChipText, styles.itemChipTextSize]}>{item.size}</Text>
                        </View>
                      )}
                      {item.color && (
                        <View style={[styles.itemChip, styles.itemChipColor]}>
                          <Text style={[styles.itemChipText, styles.itemChipTextColor]}>{item.color}</Text>
                        </View>
                      )}
                    </View>
                  )}
                </View>

                <View style={styles.itemPricing}>
                  <View style={styles.itemQuantityBadge}>
                    <Text style={styles.itemQuantityText}>×{item.quantity}</Text>
                  </View>
                  {(() => {
                    const adj = order.adjustments?.find(a => a.order_detail_id === item.id);
                    if (adj && adj.original_price !== item.unit_price) {
                      return (
                        <View style={styles.itemPriceRow}>
                          <Text style={styles.itemOriginalPrice}>
                            {formatCurrency(adj.original_price)}
                          </Text>
                          <Text style={styles.itemAdjustedPrice}>
                            {formatCurrency(item.unit_price)}
                          </Text>
                        </View>
                      );
                    }
                    return (
                      <Text style={styles.itemUnitPrice}>
                        {formatCurrency(item.unit_price)}
                      </Text>
                    );
                  })()}
                  <View style={styles.itemSubtotalWrapper}>
                    <Text style={styles.itemSubtotal}>
                      {formatCurrency(item.subtotal)}
                    </Text>
                  </View>
                </View>
              </View>
            );

            return (
              <React.Fragment key={item.id || index}>
                {index > 0 && <Divider style={styles.itemDivider} />}
                {canSwipe ? (
                  <SwipeableRow
                    onAction={() => {
                      setRefundTarget(item);
                      setShowRefundDialog(true);
                    }}
                    actionContent={
                      <View style={styles.refundAction}>
                        <LGIcon name="undo" size={22} color="#fff" />
                        <Text style={styles.refundActionText}>退款</Text>
                      </View>
                    }
                    actionWidth={80}
                  >
                    {itemContent}
                  </SwipeableRow>
                ) : itemContent}
              </React.Fragment>
            );
          })}
        </View>

        {order.adjustments && order.adjustments.length > 0 && (
          <View style={[styles.card, { paddingBottom: 9 }]}>
            <View style={styles.cardHeader}>
              <LGIcon name="price-change" size={18} color={LGColors.accent} style={styles.cardHeaderIcon} />
              <Text style={styles.sectionTitle}>
                价格调整 ({order.adjustments.length} 条)
              </Text>
            </View>
            <Divider style={styles.divider} />

            {order.adjustments.map((adj, index) => (
              <React.Fragment key={adj.id || index}>
                {index > 0 && <Divider style={styles.itemDivider} />}
                <View style={styles.adjustmentRow}>
                  <View style={styles.adjustmentInfo}>
                    <Chip
                      mode="outlined"
                      compact
                      style={styles.adjustmentTypeChip}
                      textStyle={{ color: LGColors.accent, fontSize: 12, lineHeight: 12 }}
                    >
                      {adj.adjustment_type}
                    </Chip>
                    {adj.reason && (
                      <Text style={styles.adjustmentReason} numberOfLines={1}>
                        {adj.reason}
                      </Text>
                    )}
                  </View>
                  <View style={styles.adjustmentPricing}>
                    <Text style={styles.adjustmentOriginal}>
                      {formatCurrency(adj.original_price)}
                    </Text>
                    <Text style={styles.adjustmentArrow}>→</Text>
                    <Text style={styles.adjustmentNew}>
                      {formatCurrency(adj.adjusted_price)}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </View>
        )}

        <View style={[styles.card, styles.summaryCard]}>
          <View style={styles.summaryHighlight} />
          <View style={styles.cardHeader}>
            <LGIcon name="currency-yuan" size={18} color={LGColors.primary} style={styles.cardHeaderIcon} />
            <Text style={styles.sectionTitle}>订单合计</Text>
          </View>
          <Divider style={styles.divider} />

          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>商品合计</Text>
            <Text style={styles.summaryValue}>{formatCurrency(order.total_amount)}</Text>
          </View>

          {order.discount_amount != 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>优惠金额</Text>
              <Text style={[styles.summaryValue, styles.discountValue]}>
                {order.discount_amount < 0 ? '+' : '-'}{formatCurrency(Math.abs(order.discount_amount))}
              </Text>
            </View>
          )}

          <Divider style={styles.summaryDivider} />

          <View style={styles.summaryRow}>
            <Text style={styles.finalLabel}>实收金额</Text>
            <Text style={styles.finalValue}>
              {formatCurrency(order.final_amount)}
            </Text>
          </View>
        </View>

        {!isEditing && (
            <Button
              mode="contained"
              onPress={() => setShowCancelDialog(true)}
              buttonColor={LGColors.error}
              textColor="#fff"
              style={styles.cancelButton}
              labelStyle={{ fontSize: 15 }}
              icon={({ size }) => (
                <LGIcon name="delete" size={size} color="#fff" />
              )}
            >
              删除订单
            </Button>
        )}
      </ScrollView>

      <Portal>
        <Dialog visible={showCancelDialog} onDismiss={() => setShowCancelDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>确认删除？</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogContent}>删除订单后将：</Text>
            <Text style={styles.dialogItem}>• 删除订单记录</Text>
            <Text style={styles.dialogItem}>• 恢复商品库存</Text>
            <Text style={styles.dialogWarning}>此操作不可撤销</Text>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button
              onPress={() => setShowCancelDialog(false)}
              textColor={LGColors.textMuted}
              disabled={cancelling}
            >
              取消
            </Button>
            <Button
              onPress={handleCancelOrder}
              textColor={LGColors.white}
              buttonColor={LGColors.error}
              loading={cancelling}
              labelStyle={{ marginHorizontal: 20 }}
              disabled={cancelling}
            >
              确认删除
            </Button>
          </Dialog.Actions>
        </Dialog>

        <Dialog visible={showRefundDialog} onDismiss={() => !refunding && setShowRefundDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>确认退款</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogContent}>
              确定要将 {refundTarget?.product_name || refundTarget?.barcode} 从订单中退款吗？
            </Text>
            <Text style={styles.dialogItem}>• 恢复 {refundTarget?.quantity} 件库存</Text>
            <Text style={styles.dialogItem}>• 退还金额 {formatCurrency(
              (() => {
                if (!refundTarget || !order?.adjustments) return refundTarget?.subtotal || 0;
                const discountAdj = order.adjustments.find(
                  (a) => a.adjustment_type === '整单折扣' && a.exp1
                );
                if (discountAdj?.exp1) {
                  const rate = parseFloat(discountAdj.exp1);
                  return Math.round(refundTarget.subtotal * rate * 100) / 100;
                }
                return refundTarget.subtotal || 0;
              })()
            )}</Text>
            <Text style={styles.dialogWarning}>此操作不可撤销</Text>
          </Dialog.Content>
          <Dialog.Actions style={styles.dialogActions}>
            <Button
              onPress={() => setShowRefundDialog(false)}
              textColor={LGColors.textMuted}
              disabled={refunding}
            >
              取消
            </Button>
            <Button
              onPress={handleRemoveDetail}
              textColor={LGColors.white}
              buttonColor={LGColors.error}
              loading={refunding}
              labelStyle={{ marginHorizontal: 20 }}
              disabled={refunding}
            >
              确认退款
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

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
    backgroundColor: LGColors.bgBase,
  },
  header: {
    backgroundColor: LGColors.bgCard,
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
  headerSubtitle: {
    color: LGColors.textMuted,
    fontSize: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: LGColors.iridescentPurple,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  spinner: {
    marginTop: 8,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: LGColors.textMuted,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorIconWrapper: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: LGColors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: LGColors.textPrimary,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    color: LGColors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  errorAction: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: LGRadius.pill,
    backgroundColor: LGColors.primary,
  },
  errorActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: LGColors.textOnPrimary,
  },
  card: {
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    padding: 16,
    paddingVertical: 14,
    marginBottom: 16,
    ...LGShadows.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardHeaderIcon: {
    marginRight: 5,
  },
  summaryCard: {
    borderColor: LGColors.glassBorder,
  },
  summaryHighlight: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 3,
    borderRadius: 2,
    backgroundColor: LGColors.glassHighlight,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: LGColors.textPrimary,
  },
  divider: {
    height: 1,
    marginVertical: 7,
    backgroundColor: LGColors.borderSubtle,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  infoLabelWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoLabelIcon: {
    marginRight: 6,
  },
  infoLabel: {
    fontSize: 14,
    color: LGColors.textMuted,
  },
  infoValue: {
    fontSize: 14,
    color: LGColors.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
  },
  statusChip: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: LGRadius.pill,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  statusSelectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-end',
    maxWidth: '70%',
  },
  statusSelectBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: LGColors.border,
    backgroundColor: LGColors.bgSurface,
  },
  statusSelectText: {
    fontSize: 13,
    fontWeight: '600',
    color: LGColors.textSecondary,
  },
  itemRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    alignItems: 'flex-start',
  },
  itemRight: {
    justifyContent: 'flex-start',
  },
  itemQuantityBadge: {
    backgroundColor: LGColors.chipPrimary,
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: LGRadius.sm,
    minWidth: 36,
    alignItems: 'center',
  },
  itemQuantityText: {
    fontSize: 14,
    fontWeight: '800',
    color: LGColors.primary,
    letterSpacing: 0.3,
  },
  itemInfo: {
    flex: 1,
    marginStart: 2,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '700',
    color: LGColors.textPrimary,
    marginBottom: 4,
    letterSpacing: -0.1,
  },
  itemBarcode: {
    fontSize: 11,
    color: LGColors.textMuted,
    marginBottom: 6,
    fontFamily: 'monospace',
    letterSpacing: 0.5,
  },
  itemChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginStart: -4,
  },
  itemChip: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: LGRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemChipStyle: {
    backgroundColor: LGColors.chipPurple,
  },
  itemChipTextStyle: {
    fontSize: 13,
    color: LGColors.primary,
  },
  itemChipSize: {
    backgroundColor: LGColors.chipSecondary,
  },
  itemChipTextSize: {
    color: LGColors.secondaryDark,
  },
  itemChipColor: {
    backgroundColor: LGColors.chipAccent,
  },
  itemChipTextColor: {
    color: LGColors.accentDark,
  },
  itemChipText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  itemPricing: {
    alignItems: 'flex-end',
    minWidth: 72,
  },
  itemPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    marginEnd: 3,
  },
  itemOriginalPrice: {
    fontSize: 12,
    color: LGColors.textMuted,
    textDecorationLine: 'line-through',
    marginRight: 5,
  },
  itemAdjustedPrice: {
    fontSize: 12,
    color: LGColors.textPrimary,
  },
  itemUnitPrice: {
    fontSize: 12,
    marginTop: 5,
    marginEnd: 3,
    color: LGColors.textPrimary,
  },
  itemSubtotalWrapper: {
    alignItems: 'flex-end',
  },
  itemSubtotal: {
    fontSize: 17,
    fontWeight: '800',
    color: LGColors.primary,
    letterSpacing: -0.2,
  },
  itemDivider: {
    height: 1,
    marginVertical: 6,
    backgroundColor: LGColors.borderSubtle,
  },
  refundAction: {
    backgroundColor: LGColors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 72,
    borderRadius: 6,
    marginStart: 8,
    height: '100%',
    paddingTop: 6,
  },
  refundActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  adjustmentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  adjustmentInfo: {
    flex: 1,
    marginRight: 12,
  },
  adjustmentTypeChip: {
    alignSelf: 'flex-start',
    marginBottom: 4,
    borderColor: LGColors.accent,
  },
  adjustmentReason: {
    fontSize: 12,
    color: LGColors.textMuted,
  },
  adjustmentPricing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  adjustmentOriginal: {
    fontSize: 16,
    color: LGColors.textMuted,
    textDecorationLine: 'line-through',
  },
  adjustmentArrow: {
    fontSize: 17,
    color: LGColors.textMuted,
  },
  adjustmentNew: {
    fontSize: 17,
    fontWeight: '700',
    color: LGColors.success,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  summaryLabel: {
    fontSize: 14,
    color: LGColors.textMuted,
  },
  summaryValue: {
    fontSize: 14,
    color: LGColors.textPrimary,
    fontWeight: '600',
  },
  discountValue: {
    color: LGColors.error,
  },
  summaryDivider: {
    height: 1,
    marginVertical: 6,
    backgroundColor: LGColors.borderSubtle,
  },
  finalLabel: {
    fontSize: 16,
    fontWeight: '800',
    color: LGColors.textPrimary,
    letterSpacing: 0.5,
  },
  finalValue: {
    fontSize: 28,
    fontWeight: '900',
    color: LGColors.primary,
    letterSpacing: -0.5,
  },
  editInput: {
    flex: 1,
    fontSize: 14,
    color: LGColors.textPrimary,
    backgroundColor: LGColors.bgSurface,
    borderRadius: LGRadius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: LGColors.borderSubtle,
    marginLeft: 8,
    minWidth: 120,
    textAlign: 'right',
  },
  editInputMultiline: {
    minHeight: 48,
    textAlignVertical: 'top',
  },
  actionCard: {
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
    borderWidth: 1,
    borderColor: LGColors.glassBorder,
    padding: 16,
    marginBottom: 16,
    ...LGShadows.card,
  },
  cancelButton: {
    borderColor: LGColors.error,
    borderRadius: LGRadius.md,
    marginHorizontal: 10,
    paddingVertical: 2,
  },
  dialog: {
    backgroundColor: LGColors.bgCard,
    borderRadius: LGRadius.lg,
  },
  dialogTitle: {
    color: LGColors.textPrimary,
    fontWeight: '700',
  },
  dialogContent: {
    color: LGColors.textSecondary,
    marginBottom: 8,
  },
  dialogItem: {
    color: LGColors.textSecondary,
    marginLeft: 8,
    marginBottom: 4,
  },
  dialogWarning: {
    color: LGColors.error,
    marginTop: 12,
    fontWeight: '600',
  },
  dialogActions: {
    gap: 8,
  },
});
