# 订单信息修改与退单功能设计文档

**创建日期**: 2026-04-30
**功能**: 订单详情页添加编辑和退单功能

---

## 一、需求概述

在订单详情页（OrderDetailScreen）添加两个功能：
1. **订单信息修改**：可修改客户名、联系方式、快递单号、备注
2. **订单退单**：删除订单及关联数据，恢复商品库存

---

## 二、方案选择

| 方案 | 描述 | 优缺点 |
|------|------|--------|
| **方案1（选定）** | 详情页内嵌编辑 + 底部操作栏 | 体验流畅，改动集中 |
| 方案2 | 独立编辑页面 | 职责分离清晰，但需要页面跳转 |
| 方案3 | BottomSheet弹窗编辑 | 视觉层次分明，但表单空间受限 |

---

## 三、后端 API 设计

### 3.1 订单信息修改

**端点**：`PUT /api/v1/sales/orders/{order_id}`

**请求体**：
```json
{
  "customer_name": "张三",
  "contact_phone": "13800138000",
  "express_no": "SF1234567890",
  "remarks": "尽快发货"
}
```

**响应**：
```json
{
  "code": 200,
  "message": "订单信息更新成功",
  "data": { "..." }
}
```

**实现要点**：
- 只更新传入的字段，未传入的字段保持不变
- 更新 `updated_at` 时间戳

### 3.2 订单退单

**端点**：`DELETE /api/v1/sales/orders/{order_id}`

**响应**：
```json
{
  "code": 200,
  "message": "订单已退单",
  "data": {
    "order_id": 123,
    "restored_items": [
      {"product_id": 1, "quantity": 2},
      {"product_id": 3, "quantity": 1}
    ]
  }
}
```

**实现要点**：
- 恢复库存：`stock_quantity += quantity`，`sold_quantity -= quantity`
- 删除关联数据：`order_details`、`order_price_adjustments`
- 删除订单记录

---

## 四、前端 UI 设计

### 4.1 页面布局

```
┌─────────────────────────────────────────────────────────┐
│                    订单详情页                            │
├─────────────────────────────────────────────────────────┤
│  [←返回]  订单号 XS20260430001           [编辑✏️]       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ 订单信息                                         │   │
│  │ ─────────────────────────────────────────────── │   │
│  │ 客户名    张三                              [>] │   │
│  │ 联系方式  13800138000                       [>] │   │
│  │ 快递单号  SF1234567890                      [>] │   │
│  │ 备注      尽快发货                           [>] │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ 商品明细 (3 件)                                  │   │
│  │ ...                                              │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ 订单合计                                         │   │
│  │ ...                                              │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │        [取消订单]  （红色按钮）                   │   │
│  └─────────────────────────────────────────────────┘   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 4.2 编辑模式

点击"编辑"按钮后：
1. 可编辑字段变为输入框
2. 顶部显示"保存"和"取消"按钮
3. 底部"取消订单"按钮隐藏

### 4.3 退单确认

点击"取消订单"后弹出确认对话框：
```
┌─────────────────────────────────────┐
│  确认退单？                          │
│                                      │
│  退单后将：                          │
│  • 删除订单记录                      │
│  • 恢复商品库存                      │
│                                      │
│  此操作不可撤销                      │
│                                      │
│  [取消]              [确认退单]      │
└─────────────────────────────────────┘
```

---

## 五、需要修改的文件

| 文件 | 修改内容 |
|------|----------|
| `backend/app/routes/sales.py` | 添加 PUT 和 DELETE 路由 |
| `backend/app/services/order_service.py` | 添加 `update_order_info()` 和 `cancel_order()` 方法 |
| `mobile-app/src/api/sales.ts` | 添加 `updateOrderInfo()` 和 `cancelOrder()` API 函数 |
| `mobile-app/src/screens/orders/OrderDetailScreen.tsx` | 添加编辑模式、退单功能、确认对话框 |

---

## 六、关键实现细节

### 6.1 后端退单逻辑

```python
@staticmethod
def cancel_order(order_id):
    order = Order.query.filter_by(id=order_id).first()
    if not order:
        return False, '订单不存在'
    
    restored_items = []
    
    # 恢复库存
    for detail in order.order_details:
        inventory = Inventory.query.filter_by(product_id=detail.product_id).first()
        if inventory:
            inventory.stock_quantity += detail.quantity
            inventory.sold_quantity -= detail.quantity
            restored_items.append({
                'product_id': detail.product_id,
                'quantity': detail.quantity
            })
    
    # 删除关联数据
    OrderDetail.query.filter_by(order_id=order_id).delete()
    OrderPriceAdjustment.query.filter_by(order_id=order_id).delete()
    
    # 删除订单
    db.session.delete(order)
    db.session.commit()
    
    return True, {'order_id': order_id, 'restored_items': restored_items}
```

### 6.2 前端状态管理

```typescript
const [isEditing, setIsEditing] = useState(false);
const [editForm, setEditForm] = useState({
  customer_name: '',
  contact_phone: '',
  express_no: '',
  remarks: '',
});
const [showCancelDialog, setShowCancelDialog] = useState(false);
```

### 6.3 API 函数

```typescript
// 更新订单信息
export async function updateOrderInfo(orderId: number, data: {
  customer_name?: string;
  contact_phone?: string;
  express_no?: string;
  remarks?: string;
}): Promise<Order> {
  const client = await getApiClient();
  const response = await client.put<ApiResponse<Order>>(
    `/sales/orders/${orderId}`,
    data
  );
  return unwrapData(response);
}

// 退单
export async function cancelOrder(orderId: number): Promise<{
  order_id: number;
  restored_items: Array<{ product_id: number; quantity: number }>;
}> {
  const client = await getApiClient();
  const response = await client.delete<ApiResponse<{
    order_id: number;
    restored_items: Array<{ product_id: number; quantity: number }>;
  }>>(`/sales/orders/${orderId}`);
  return unwrapData(response);
}
```

---

## 七、测试要点

1. 修改订单信息后，重新加载页面验证数据已更新
2. 退单后，检查订单列表中该订单已消失
3. 退单后，检查商品库存已恢复
4. 验证编辑模式下只能修改指定字段
5. 验证退单确认对话框的取消和确认功能
