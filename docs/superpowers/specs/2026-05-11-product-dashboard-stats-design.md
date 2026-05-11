# 商品管理页汇总统计设计

> 日期: 2026-05-11

## 背景

商品管理页（ProductList.vue）需要在搜索栏上方展示全局汇总统计信息，帮助用户快速了解商品库存和销售的整体情况。

## 概述

新增独立 API 接口 `GET /api/v1/products/dashboard-stats`，返回 14 个汇总指标。前端在搜索栏上方以分组卡片形式展示。

## API 设计

### 接口

```
GET /api/v1/products/dashboard-stats
```

### 返回结构

```json
{
  "code": 200,
  "data": {
    "total_style_count": 120,
    "total_piece_count": 580,
    "in_stock_style_count": 95,
    "in_stock_piece_count": 320,
    "sold_style_count": 68,
    "sold_piece_count": 260,
    "total_purchase_amount": 52000.00,
    "total_sale_amount": 78000.00,
    "total_profit_amount": 26000.00,
    "total_profit_rate": 50.00,
    "actual_sold_amount": 71200.00,
    "actual_sold_purchase_amount": 52000.00,
    "actual_sold_profit": 19200.00,
    "actual_sold_profit_rate": 36.92
  }
}
```

### 字段说明

| 字段 | 含义 | 计算方式 |
|------|------|----------|
| total_style_count | 总商品款数 | COUNT(DISTINCT style_no) WHERE is_active=1 |
| total_piece_count | 总商品件数 | SUM(stock_quantity + sold_quantity) |
| in_stock_style_count | 总在库款数 | COUNT(DISTINCT style_no) WHERE stock_quantity > 0 |
| in_stock_piece_count | 总在库件数 | SUM(stock_quantity) |
| sold_style_count | 总销售款数 | COUNT(DISTINCT style_no) WHERE sold_quantity > 0 |
| sold_piece_count | 总销售件数 | SUM(sold_quantity) |
| total_purchase_amount | 总进货金额 | SUM(purchase_price × (stock_quantity + sold_quantity)) |
| total_sale_amount | 总销售金额 | SUM(sale_price × sold_quantity) |
| total_profit_amount | 总利润金额 | total_sale_amount - total_purchase_amount |
| total_profit_rate | 总利润率 | (total_profit / total_purchase_amount) × 100% |
| actual_sold_amount | 总已售金额 | SUM(orders.final_amount) |
| actual_sold_purchase_amount | 总已售进货金额 | SUM(products.purchase_price × order_details.quantity) via orders→order_details→products |
| actual_sold_profit | 总已售利润 | actual_sold_amount - actual_sold_purchase_amount |
| actual_sold_profit_rate | 总已售利润率 | (actual_sold_profit / actual_sold_purchase_amount) × 100% |

### 计算逻辑

**商品+库存维度**（联表 products JOIN inventory，WHERE is_active=1）：
- 款数通过 COUNT(DISTINCT style_no) 计算
- 件数和金额通过 SUM 聚合计算

**订单维度**：
- 总已售金额：直接 SUM(orders.final_amount)，取所有订单的实收金额
- 总已售进货金额：通过 orders → order_details → products 关联，SUM(purchase_price × quantity)

**利润率**：采用成本利润率，即 (收入 - 成本) / 成本 × 100%。分母为 0 时返回 0。

## 后端改动

### 1. `backend/app/services/product_service.py`

新增静态方法 `get_dashboard_stats()`：

```python
@staticmethod
def get_dashboard_stats():
    """获取商品管理页汇总统计（14个指标）"""
    # 1. 商品+库存维度查询（products JOIN inventory）
    # 2. 订单维度查询（orders → order_details → products）
    # 3. 计算利润和利润率
    # 4. 返回结果字典
```

需要额外导入 `Order` 和 `OrderDetail` 模型。

### 2. `backend/app/routes/products.py`

新增路由：

```python
@products_bp.route('/dashboard-stats', methods=['GET'])
def get_dashboard_stats():
    """商品管理页汇总统计"""
    success, result = ProductService.get_dashboard_stats()
    if success:
        return success_response(result)
    else:
        return error_response(result)
```

### 3. `frontend/src/api/product.js`

新增 API 函数：

```javascript
export function getProductDashboardStats() {
  return request({
    url: '/products/dashboard-stats',
    method: 'get',
  })
}
```

## 前端改动

### `frontend/src/views/ProductList.vue`

在搜索栏（`.search-bar`）上方插入汇总区域：

**布局**：3 组卡片，横向排列，每组内指标以小卡片形式展示。

**分组**：
1. **商品概览**（6 项）：总商品款数、总商品件数、总在库款数、总在库件数、总销售款数、总销售件数
2. **销售分析**（4 项）：总进货金额、总销售金额、总利润金额、总利润率
3. **实际成交**（4 项）：总已售金额、总已售进货金额、总已售利润、总已售利润率

**交互**：
- 页面加载时（onMounted）调用一次 `getProductDashboardStats()`
- 全量统计，不跟随搜索条件变化
- 金额格式化：`¥xx,xxx.xx`
- 利润率格式化：`xx.xx%`

**样式**：
- 与现有页面风格一致（使用 CSS 变量）
- 卡片使用 `var(--color-bg-card)` 背景
- 利润类指标使用绿色/红色区分正负

## 不做的事

- 不修改现有 `/summary` 接口
- 汇总数据不跟随搜索条件联动
- 不做缓存（每次页面加载重新查询）
