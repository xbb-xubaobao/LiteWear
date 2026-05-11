# 订单明细单商品删除 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现订单中单个商品的退款删除功能，支持左滑删除交互，自动恢复库存并重算订单金额。

**Architecture:** 后端新增 `DELETE /api/v1/sales/orders/{order_id}/details/{detail_id}` 端点，在单事务中完成库存恢复、金额重算和明细删除；前端使用 `react-native-gesture-handler` 的 `Swipeable` 组件实现左滑删除交互，复用 `react-native-paper` 的 Dialog 进行确认。

**Tech Stack:** Flask, SQLAlchemy (后端), React Native, react-native-gesture-handler, react-native-paper (前端)

---

### Task 1: 后端 - 新增 remove_order_detail 服务方法

**Files:**
- Modify: `backend/app/services/order_service.py` (在 `cancel_order` 方法后新增)

- [ ] **Step 1: 在 OrderService 类中新增 remove_order_detail 静态方法**

在 `backend/app/services/order_service.py` 的 `cancel_order` 方法（第493行）之后，添加以下方法：

```python
    @staticmethod
    def remove_order_detail(order_id, detail_id):
        try:
            order = Order.query.filter_by(id=order_id).first()
            if not order:
                return False, f'订单ID {order_id} 不存在'

            detail = OrderDetail.query.filter_by(id=detail_id, order_id=order_id).first()
            if not detail:
                return False, f'订单明细ID {detail_id} 不存在'

            inventory = Inventory.query.filter_by(product_id=detail.product_id).first()
            if inventory:
                inventory.stock_quantity += detail.quantity
                inventory.sold_quantity -= detail.quantity
                inventory.last_updated = datetime.now()

            restored = {
                'product_id': detail.product_id,
                'quantity': detail.quantity,
            }

            removed_subtotal = float(detail.subtotal)

            OrderPriceAdjustment.query.filter_by(order_detail_id=detail_id).delete()

            db.session.flush()

            remaining_count = OrderDetail.query.filter(
                OrderDetail.order_id == order_id,
                OrderDetail.id != detail_id,
            ).count()

            if remaining_count == 0:
                OrderPriceAdjustment.query.filter_by(order_id=order_id).delete()
                db.session.delete(order)
                db.session.commit()
                return True, {
                    'order_deleted': True,
                    'order_id': order_id,
                    'restored': restored,
                }

            old_total = float(order.total_amount)
            old_discount = float(order.discount_amount)

            db.session.delete(detail)

            new_total = round(old_total - removed_subtotal, 2)

            order_discount_adj = OrderPriceAdjustment.query.filter(
                OrderPriceAdjustment.order_id == order_id,
                OrderPriceAdjustment.order_detail_id == None,
                OrderPriceAdjustment.adjustment_type == '整单折扣',
            ).first()

            if order_discount_adj and order_discount_adj.exp1:
                discount_rate = float(order_discount_adj.exp1)
                new_discount = round(new_total * (1 - discount_rate), 2)
            elif old_total > 0:
                new_discount = round(old_discount * (new_total / old_total), 2)
            else:
                new_discount = 0

            new_final = round(new_total - new_discount, 2)

            order.total_amount = new_total
            order.discount_amount = new_discount
            order.final_amount = new_final

            if order_discount_adj:
                order_discount_adj.original_price = new_total
                order_discount_adj.adjusted_price = new_final

            db.session.commit()

            return True, {
                'order_deleted': False,
                'order': order.to_dict(include_details=True),
                'restored': restored,
            }

        except Exception as e:
            db.session.rollback()
            return False, f'删除订单明细失败: {str(e)}'
```

- [ ] **Step 2: 验证后端语法正确**

Run: `cd backend && python -c "from app.services.order_service import OrderService; print('OK')"`
Expected: `OK`

---

### Task 2: 后端 - 新增删除明细的 API 路由

**Files:**
- Modify: `backend/app/routes/sales.py` (在 `cancel_order` 路由前新增)

- [ ] **Step 1: 在 sales.py 中新增路由函数**

在 `backend/app/routes/sales.py` 的 `cancel_order` 函数（第155行）之前，添加：

```python
@sales_bp.route('/orders/<int:order_id>/details/<int:detail_id>', methods=['DELETE'])
def remove_order_detail(order_id, detail_id):
    """
    删除订单中的单个商品明细
    DELETE /api/v1/sales/orders/{order_id}/details/{detail_id}
    """
    success, result = OrderService.remove_order_detail(order_id, detail_id)
    if success:
        if result.get('order_deleted'):
            return success_response(result, '商品已退款，订单已自动删除')
        else:
            return success_response(result, '商品已退款')
    else:
        return error_response(result)
```

- [ ] **Step 2: 验证路由注册无误**

Run: `cd backend && python -c "from app.routes.sales import sales_bp; print('Routes:', [r.rule for r in sales_bp.deferred_functions])"`
Expected: 输出包含路由信息，无报错

---

### Task 3: 前端 - 新增 removeOrderDetail API 函数

**Files:**
- Modify: `mobile-app/src/api/sales.ts` (在 `cancelOrder` 函数后新增)

- [ ] **Step 1: 在 sales.ts 末尾新增 removeOrderDetail 函数**

在 `mobile-app/src/api/sales.ts` 的 `cancelOrder` 函数之后（文件末尾），添加：

```typescript
export async function removeOrderDetail(
  orderId: number,
  detailId: number
): Promise<{
  order_deleted: boolean;
  order?: Order;
  order_id?: number;
  restored: { product_id: number; quantity: number };
}> {
  const client = await getApiClient();
  const response = await client.delete<ApiResponse<{
    order_deleted: boolean;
    order?: Order;
    order_id?: number;
    restored: { product_id: number; quantity: number };
  }>>(`/sales/orders/${orderId}/details/${detailId}`);
  return unwrapData(response);
}
```

---

### Task 4: 前端 - OrderDetailScreen 左滑删除交互

**Files:**
- Modify: `mobile-app/src/screens/orders/OrderDetailScreen.tsx`

- [ ] **Step 1: 添加 import 语句**

在 `OrderDetailScreen.tsx` 第1行的 import 区域，添加 `Swipeable` 和 `RectButton` 的导入，并添加 `removeOrderDetail` API 导入。

将现有的：
```typescript
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
```

替换为：
```typescript
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Animated as RNAnimated,
} from 'react-native';
import { Swipeable, RectButton } from 'react-native-gesture-handler';
```

将现有的 API 导入行：
```typescript
import { getOrderDetail, updateOrderInfo, cancelOrder } from '@/api/sales';
```

替换为：
```typescript
import { getOrderDetail, updateOrderInfo, cancelOrder, removeOrderDetail } from '@/api/sales';
```

- [ ] **Step 2: 添加退款相关的 state**

在 `OrderDetailScreen` 函数组件内，现有 state 声明区域（第44行 `const [snackbarMessage, setSnackbarMessage] = useState('');` 之后），添加：

```typescript
  const [showRefundDialog, setShowRefundDialog] = useState(false);
  const [refundTarget, setRefundTarget] = useState<OrderItem | null>(null);
  const [refunding, setRefunding] = useState(false);
```

- [ ] **Step 3: 添加 handleRemoveDetail 处理函数**

在 `handleCancelOrder` 函数（约第155行）之后，添加：

```typescript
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
```

- [ ] **Step 4: 为每个商品明细行包裹 Swipeable**

在商品明细渲染区域（约第449-500行），将每个商品行用 `Swipeable` 包裹。

找到：
```tsx
          {order.items?.map((item, index) => (
            <React.Fragment key={item.id || index}>
              {index > 0 && <Divider style={styles.itemDivider} />}
              <View style={styles.itemRow}>
```

替换为：
```tsx
          {order.items?.map((item, index) => {
            const canSwipe = !isEditing && !!order.id && order.order_status !== 'cancelled' && order.payment_status !== 'refunded' && order.items!.length > 1;
            const itemContent = (
              <>
                {index > 0 && <Divider style={styles.itemDivider} />}
                <View style={styles.itemRow}>
```

然后找到该 map 的闭合部分（在 `<Text style={styles.itemSubtotal}>` 之后）：
```tsx
                  </View>
                </View>
              </View>
            </React.Fragment>
          ))}
```

替换为：
```tsx
                  </View>
                </View>
              </View>
              </>
            );

            if (!canSwipe) {
              return <React.Fragment key={item.id || index}>{itemContent}</React.Fragment>;
            }

            const renderRightActions = (progress: RNAnimated.AnimatedInterpolation<number>) => {
              return (
                <RectButton
                  style={styles.refundAction}
                  onPress={() => {
                    setRefundTarget(item);
                    setShowRefundDialog(true);
                  }}
                >
                  <LGIcon name="undo" size={22} color="#fff" />
                  <Text style={styles.refundActionText}>退款</Text>
                </RectButton>
              );
            };

            return (
              <Swipeable
                key={item.id || index}
                renderRightActions={renderRightActions}
                overshootRight={false}
                friction={2}
              >
                {itemContent}
              </Swipeable>
            );
          })}
```

注意：当 `order.items!.length <= 1` 时（只剩1件商品），禁用左滑，避免用户误操作导致整单被删。此时退款等同于整单退单，应使用底部的「删除订单」按钮。

- [ ] **Step 5: 添加退款确认弹窗**

在现有「确认删除」Dialog 的 `</Portal>` 之前，添加退款确认弹窗：

```tsx
        <Dialog visible={showRefundDialog} onDismiss={() => !refunding && setShowRefundDialog(false)} style={styles.dialog}>
          <Dialog.Title style={styles.dialogTitle}>确认退款</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogContent}>
              确定要将 {refundTarget?.product_name || refundTarget?.barcode} 从订单中退款吗？
            </Text>
            <Text style={styles.dialogItem}>• 恢复 {refundTarget?.quantity} 件库存</Text>
            <Text style={styles.dialogItem}>• 退还金额 {formatCurrency(refundTarget?.subtotal || 0)}</Text>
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
```

- [ ] **Step 6: 添加退款按钮样式**

在 `styles` 的 `StyleSheet.create({...})` 中，找到 `itemDivider` 样式（约第950行），在其后添加：

```typescript
  refundAction: {
    backgroundColor: LGColors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    marginBottom: 16,
    borderRadius: LGRadius.lg,
    marginLeft: 8,
  },
  refundActionText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
  },
```

- [ ] **Step 7: 验证 TypeScript 编译通过**

Run: `cd mobile-app && npx tsc --noEmit`
Expected: 无错误输出

---

### Task 5: 验证完整功能

- [ ] **Step 1: 启动后端服务**

Run: `cd backend && python run.py`
Expected: 服务启动在 16601 端口

- [ ] **Step 2: 手动测试 API**

使用 curl 或 Postman 测试：
```bash
# 1. 先获取一个有多个商品的订单详情
curl http://localhost:16601/api/v1/sales/orders?page=1&size=5

# 2. 获取该订单详情，记录 order_id 和某个 detail_id
curl http://localhost:16601/api/v1/sales/orders/{order_id}

# 3. 调用删除明细 API
curl -X DELETE http://localhost:16601/api/v1/sales/orders/{order_id}/details/{detail_id}

# 4. 验证订单金额已重算，库存已恢复
curl http://localhost:16601/api/v1/sales/orders/{order_id}
```

Expected: 返回 `order_deleted: false`，订单金额减少，库存恢复

- [ ] **Step 3: 启动移动端并测试左滑交互**

Run: `cd mobile-app && npx expo start`
Expected: 在订单详情页，商品行可以左滑露出红色退款按钮，点击后弹出确认弹窗
