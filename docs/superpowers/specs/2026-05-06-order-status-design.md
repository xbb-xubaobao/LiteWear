# 订单状态和支付状态扩展设计文档

**创建日期**: 2026-05-06
**项目**: 服装入库销售管理系统 - 移动端APP
**需求来源**: 用户需求扩展订单状态和支付状态功能

## 1. 需求概述

### 1.1 支付状态扩展
- 移除原有的"已确认"状态
- 扩展为5种状态：未支付、已支付、部分支付、退款、已取消

### 1.2 订单状态新增
- 新增订单状态字段
- 支持4种状态：确认、发货、完成、取消

### 1.3 界面交互
- 提交订单时显示支付状态和订单状态选择
- 订单列表显示支付状态和订单状态
- 订单详情页显示并支持编辑两种状态

## 2. 状态定义

### 2.1 支付状态 (payment_status)
| 值 | 中文名称 | 说明 | 颜色方案 |
|---|---|---|---|
| `unpaid` | 未支付 | 订单未支付 | 红色/警告色 |
| `paid` | 已支付 | 订单已全额支付 | 绿色/成功色 |
| `partial` | 部分支付 | 订单部分支付 | 橙色/警告色 |
| `refunded` | 退款 | 订单已退款 | 紫色/信息色 |
| `cancelled` | 已取消 | 订单取消后的支付状态 | 灰色/中性色 |

### 2.2 订单状态 (order_status)
| 值 | 中文名称 | 说明 | 颜色方案 |
|---|---|---|---|
| `confirmed` | 确认 | 订单已确认 | 蓝色/主要色 |
| `shipped` | 发货 | 订单已发货 | 橙色/警告色 |
| `completed` | 完成 | 订单已完成 | 绿色/成功色 |
| `cancelled` | 取消 | 订单已取消 | 红色/错误色 |

## 3. 数据库设计

### 3.1 字段变更
```sql
-- 添加订单状态字段
ALTER TABLE orders ADD order_status VARCHAR(20) NOT NULL DEFAULT 'confirmed';

-- 更新现有订单的支付状态
UPDATE orders SET payment_status = 'paid' WHERE payment_status = '已确认';
```

### 3.2 字段说明
- `payment_status`: VARCHAR(20)，非空，默认值根据业务逻辑设置
- `order_status`: VARCHAR(20)，非空，默认值为'confirmed'

## 4. 前端设计

### 4.1 类型定义 (types/order.ts)
```typescript
export type PaymentStatus = 'unpaid' | 'paid' | 'partial' | 'refunded' | 'cancelled';
export type OrderStatus = 'confirmed' | 'shipped' | 'completed' | 'cancelled';

export interface Order {
  // ... 现有字段
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  // ... 其他字段
}
```

### 4.2 状态配置 (utils/statusConfig.ts)
```typescript
export const paymentStatusConfig = {
  unpaid: { color: '#EF4444', label: '未支付', bg: '#FEE2E2' },
  paid: { color: '#10B981', label: '已支付', bg: '#D1FAE5' },
  partial: { color: '#F59E0B', label: '部分支付', bg: '#FEF3C7' },
  refunded: { color: '#8B5CF6', label: '退款', bg: '#EDE9FE' },
  cancelled: { color: '#6B7280', label: '已取消', bg: '#F3F4F6' },
};

export const orderStatusConfig = {
  confirmed: { color: '#3B82F6', label: '确认', bg: '#DBEAFE' },
  shipped: { color: '#F59E0B', label: '发货', bg: '#FEF3C7' },
  completed: { color: '#10B981', label: '完成', bg: '#D1FAE5' },
  cancelled: { color: '#EF4444', label: '取消', bg: '#FEE2E2' },
};
```

### 4.3 界面组件

#### 4.3.1 订单卡片 (OrderCard.tsx)
- 在支付状态后面添加订单状态显示
- 使用相同的样式方案

#### 4.3.2 订单详情 (OrderDetailScreen.tsx)
- 显示订单状态
- 编辑模式下可修改支付状态和订单状态

#### 4.3.3 提交订单对话框 (HomeScreen.tsx)
- 添加支付状态选择（默认：已支付）
- 添加订单状态选择（默认：确认）

## 5. API 接口设计

### 5.1 创建订单
```typescript
interface CreateOrderPayload {
  // ... 现有字段
  payment_status?: PaymentStatus; // 可选，默认'unpaid'
  order_status?: OrderStatus;     // 可选，默认'confirmed'
}
```

### 5.2 更新订单
```typescript
interface UpdateOrderPayload {
  // ... 现有字段
  payment_status?: PaymentStatus;
  order_status?: OrderStatus;
}
```

## 6. 实现步骤

1. **数据库变更**: 执行SQL语句添加字段
2. **类型定义**: 更新TypeScript类型
3. **工具函数**: 创建状态配置工具
4. **组件更新**: 
   - 更新OrderCard组件
   - 更新OrderDetailScreen组件
   - 更新HomeScreen提交对话框
5. **API更新**: 更新API接口定义

## 7. 测试要点

- [ ] 支付状态显示正确
- [ ] 订单状态显示正确
- [ ] 提交订单时状态选择功能正常
- [ ] 订单详情页状态编辑功能正常
- [ ] 默认状态设置正确
- [ ] 状态颜色显示正确

## 8. 注意事项

1. 向后兼容：确保现有订单数据能正常显示
2. 状态验证：确保状态值符合定义的枚举
3. 用户体验：状态选择应清晰直观
4. 数据一致性：确保前后端状态定义一致
