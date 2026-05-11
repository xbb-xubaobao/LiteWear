# 订单明细单商品删除设计文档

**创建日期**: 2026-05-07
**项目**: 服装入库销售管理系统 - 移动端APP
**需求来源**: 订单中退单一件商品，而非整单退单

## 1. 需求概述

### 1.1 问题描述
当前系统仅支持整单退单（`DELETE /api/v1/sales/orders/{order_id}`），无法对订单中的单个商品进行退款删除。当一个订单包含多件商品、仅退其中一件时，需要支持单商品删除。

### 1.2 核心功能
- 在订单详情页的商品明细列表中，左滑某件商品露出删除按钮
- 点击删除后弹出确认弹窗
- 确认后删除该商品明细，恢复库存，重算订单金额
- 如果删除后订单无剩余商品，自动删除整单

### 1.3 交互入口
- 页面：`OrderDetailScreen.tsx` → 商品明细区域
- 操作：左滑商品行 → 显示红色「退款」按钮 → 点击 → 确认弹窗 → 执行删除

## 2. API 设计

### 2.1 新增端点

```
DELETE /api/v1/sales/orders/{order_id}/details/{detail_id}
```

**请求参数**：路径参数，无需 body

**成功响应（订单仍有剩余商品）**：
```json
{
  "code": 200,
  "message": "商品已退款",
  "data": {
    "order_deleted": false,
    "order": { ... },
    "restored": {
      "product_id": 1,
      "quantity": 1
    }
  }
}
```

**成功响应（最后一件商品被删除，整单删除）**：
```json
{
  "code": 200,
  "message": "商品已退款，订单已自动删除",
  "data": {
    "order_deleted": true,
    "order_id": 123,
    "restored": {
      "product_id": 1,
      "quantity": 1
    }
  }
}
```

**错误响应**：
```json
{
  "code": 404,
  "message": "订单ID {id} 不存在"
}
```

### 2.2 前端 API 封装

在 `mobile-app/src/api/sales.ts` 中新增：

```typescript
export async function removeOrderDetail(
  orderId: number,
  detailId: number
): Promise<{
  order_deleted: boolean;
  order?: Order;
  order_id?: number;
  restored: { product_id: number; quantity: number };
}>
```

## 3. 后端设计

### 3.1 路由层 (`backend/app/routes/sales.py`)

新增路由函数 `remove_order_detail(order_id, detail_id)`，调用 `OrderService.remove_order_detail(order_id, detail_id)`。

### 3.2 服务层 (`backend/app/services/order_service.py`)

新增静态方法 `OrderService.remove_order_detail(order_id, detail_id)`，在单个数据库事务中完成以下步骤：

| 步骤 | 操作 | 说明 |
|------|------|------|
| 1 | 查询 order | 校验订单存在 |
| 2 | 查询 detail | 校验明细存在且属于该订单 |
| 3 | 恢复库存 | `Inventory.stock_quantity += detail.quantity`，`Inventory.sold_quantity -= detail.quantity` |
| 4 | 删除该明细的单品改价 | `OrderPriceAdjustment` 中 `order_detail_id == detail.id` 的记录 |
| 5 | 删除明细 | `db.session.delete(detail)` |
| 6 | 重算订单金额 | 见下方金额重算规则 |
| 7 | 判断剩余明细 | 无剩余 → 删除整单（删除关联价格调整 + 删除订单） |
| 8 | commit + 返回 | 有剩余 → 返回更新后订单；无剩余 → 返回删除确认 |

### 3.3 金额重算规则

```
removed_subtotal = detail.subtotal
old_total_amount = float(order.total_amount)
old_discount = float(order.discount_amount)

new_total_amount = old_total_amount - removed_subtotal

# 查找整单折扣记录
order_discount_adj = OrderPriceAdjustment.query.filter(
    OrderPriceAdjustment.order_id == order_id,
    OrderPriceAdjustment.order_detail_id == None,
    OrderPriceAdjustment.adjustment_type == '整单折扣'
).first()

if order_discount_adj and order_discount_adj.exp1:
    # 使用折扣率重算（exp1 存储折扣率，如 0.8 表示八折）
    discount_rate = float(order_discount_adj.exp1)
    new_discount = round(new_total_amount * (1 - discount_rate), 2)
elif old_total_amount > 0:
    # 无折扣率时等比缩减
    new_discount = round(old_discount * (new_total_amount / old_total_amount), 2)
else:
    new_discount = 0

new_final_amount = round(new_total_amount - new_discount, 2)

# 更新订单
order.total_amount = new_total_amount
order.discount_amount = new_discount
order.final_amount = new_final_amount

# 更新整单折扣记录
if order_discount_adj:
    order_discount_adj.original_price = new_total_amount
    order_discount_adj.adjusted_price = new_final_amount
```

### 3.4 最后一件商品删除

当删除明细后 `len(order.order_details) == 0`（注意 SQLAlchemy 关系中已删除的 detail 仍在内存中需排除）：

1. 删除所有 `OrderPriceAdjustment`（`order_id` 匹配）
2. 删除订单 `db.session.delete(order)`
3. 返回 `order_deleted = True`

## 4. 前端设计

### 4.1 左滑删除交互

使用 `react-native-gesture-handler` 的 `Swipeable` 组件包裹每个商品明细行。

**Swipeable 配置**：
- `renderRightActions`：渲染红色删除区域（宽度 80px）
- 右滑方向：从右向左滑（左侧露出操作按钮）

**删除区域 UI**：
- 背景色：`LGColors.error`（红色）
- 图标：`LGIcon` 使用 `delete-outline`
- 文字：「退款」
- 尺寸：与商品行等高，宽 80px

### 4.2 确认弹窗

复用 `react-native-paper` 的 `Dialog` + `Portal` 组件（项目已有使用模式）。

**弹窗内容**：
- 标题：「确认退款」
- 正文：「确定要将 {product_name} 从订单中退款吗？将恢复 {quantity} 件库存。」
- 按钮：「取消」/「确认退款」（红色）

### 4.3 删除后处理

- `order_deleted == false`：用返回的 order 数据刷新页面状态（调用 `setOrder(updatedOrder)`）
- `order_deleted == true`：显示 Snackbar「商品已退款，订单已自动删除」，延迟后 `navigation.goBack()`

### 4.4 边界情况

| 场景 | 处理方式 |
|------|----------|
| 只剩一件商品时左滑删除 | 正常操作，后端会自动删除整单 |
| 离线订单 | 仅在线订单支持此功能，离线订单禁用左滑（订单无 `id` 时判断） |
| 删除中网络异常 | Snackbar 提示错误，不修改本地状态 |
| 已取消/已退款订单 | 订单状态为 `cancelled` 或支付状态为 `refunded` 时禁用左滑删除 |

### 4.5 新增状态管理

在 `OrderDetailScreen` 中新增：
```typescript
const [showRefundDialog, setShowRefundDialog] = useState(false);
const [refundTarget, setRefundTarget] = useState<OrderItem | null>(null);
const [refunding, setRefunding] = useState(false);
```

## 5. 涉及文件清单

| 文件 | 改动类型 | 说明 |
|------|----------|------|
| `backend/app/routes/sales.py` | 修改 | 新增路由 `DELETE orders/{id}/details/{id}` |
| `backend/app/services/order_service.py` | 修改 | 新增 `remove_order_detail` 方法 |
| `mobile-app/src/api/sales.ts` | 修改 | 新增 `removeOrderDetail` 函数 |
| `mobile-app/src/screens/orders/OrderDetailScreen.tsx` | 修改 | 左滑删除交互 + 确认弹窗 + 删除逻辑 |

## 6. 不做的事

- 不新增数据库表或字段
- 不修改现有 `cancel_order` 整单退单逻辑
- 不支持批量删除多件商品
- 不处理离线场景的单商品删除（离线订单禁用此功能）
- 不新增前端页面或路由
