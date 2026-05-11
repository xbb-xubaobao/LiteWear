# 商品管理页汇总统计 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在商品管理页搜索栏上方展示 14 个全局汇总统计指标（商品概览、销售分析、实际成交）

**Architecture:** 新增独立 API `GET /api/v1/products/dashboard-stats`，后端 Service 层聚合 products/inventory/orders/order_details 四张表数据，前端以分组卡片展示。

**Tech Stack:** Flask (SQLAlchemy ORM), Vue 3 + Element Plus

---

## File Structure

| Action | File | Responsibility |
|--------|------|----------------|
| Modify | `backend/app/services/product_service.py:1-8` | 新增 import (Order, OrderDetail) |
| Modify | `backend/app/services/product_service.py:341-391` | 新增 `get_dashboard_stats()` 方法 |
| Modify | `backend/app/routes/products.py:70-81` | 新增 `/dashboard-stats` 路由 |
| Modify | `frontend/src/api/product.js:93` | 新增 `getProductDashboardStats()` |
| Modify | `frontend/src/views/ProductList.vue:27-64` | 新增汇总卡片区域 |
| Modify | `frontend/src/views/ProductList.vue:326-330` | 新增 import 和数据加载 |
| Modify | `frontend/src/views/ProductList.vue:617-824` | 新增汇总卡片样式 |

---

### Task 1: 后端 — 新增 `get_dashboard_stats()` Service 方法

**Files:**
- Modify: `backend/app/services/product_service.py:4,7-8` (imports)
- Modify: `backend/app/services/product_service.py:341` (new method)

- [ ] **Step 1: 添加模型导入**

在 `backend/app/services/product_service.py` 第 4 行后追加导入：

```python
# 当前第 4-8 行:
from sqlalchemy import or_, func
from app import db
from app.models.product import Product
from app.models.inventory import Inventory
from app.services.barcode_service import BarcodeService

# 修改为:
from sqlalchemy import or_, func
from app import db
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.order import Order
from app.models.order_detail import OrderDetail
from app.services.barcode_service import BarcodeService
```

- [ ] **Step 2: 添加 `get_dashboard_stats()` 方法**

在 `get_product_summary()` 方法之后（第 391 行之后）追加：

```python
    @staticmethod
    def get_dashboard_stats():
        """
        获取商品管理页汇总统计（14个指标）

        Returns:
            (success, result): 成功返回 (True, stats_dict)，失败返回 (False, error_message)
        """
        try:
            # === 商品+库存维度 ===
            # 联表查询 products JOIN inventory
            stats = db.session.query(
                func.count(func.distinct(Product.style_no)).label('total_style_count'),
                func.sum(
                    func.coalesce(Inventory.stock_quantity, 0) +
                    func.coalesce(Inventory.sold_quantity, 0)
                ).label('total_piece_count'),
                func.sum(func.coalesce(Inventory.stock_quantity, 0)).label('in_stock_piece_count'),
                func.sum(func.coalesce(Inventory.sold_quantity, 0)).label('sold_piece_count'),
                func.sum(
                    func.coalesce(Product.purchase_price, 0) *
                    (func.coalesce(Inventory.stock_quantity, 0) + func.coalesce(Inventory.sold_quantity, 0))
                ).label('total_purchase_amount'),
                func.sum(
                    func.coalesce(Product.sale_price, 0) *
                    func.coalesce(Inventory.sold_quantity, 0)
                ).label('total_sale_amount'),
            ).outerjoin(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1
            ).first()

            total_style_count = int(stats.total_style_count or 0)
            total_piece_count = int(stats.total_piece_count or 0)
            in_stock_piece_count = int(stats.in_stock_piece_count or 0)
            sold_piece_count = int(stats.sold_piece_count or 0)
            total_purchase_amount = float(stats.total_purchase_amount or 0)
            total_sale_amount = float(stats.total_sale_amount or 0)

            # 在库款数：stock_quantity > 0 的 distinct style_no
            in_stock_style_count = db.session.query(
                func.count(func.distinct(Product.style_no))
            ).join(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1,
                Inventory.stock_quantity > 0
            ).scalar() or 0
            in_stock_style_count = int(in_stock_style_count)

            # 已售款数：sold_quantity > 0 的 distinct style_no
            sold_style_count = db.session.query(
                func.count(func.distinct(Product.style_no))
            ).join(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1,
                Inventory.sold_quantity > 0
            ).scalar() or 0
            sold_style_count = int(sold_style_count)

            # 利润计算
            total_profit_amount = total_sale_amount - total_purchase_amount
            total_profit_rate = round(
                (total_profit_amount / total_purchase_amount * 100) if total_purchase_amount > 0 else 0, 2
            )

            # === 订单维度 ===
            # 总已售金额：SUM(orders.final_amount)
            actual_sold_amount = db.session.query(
                func.sum(func.coalesce(Order.final_amount, 0))
            ).scalar() or 0
            actual_sold_amount = float(actual_sold_amount)

            # 总已售进货金额：SUM(purchase_price × order_details.quantity)
            actual_sold_purchase_amount = db.session.query(
                func.sum(
                    func.coalesce(Product.purchase_price, 0) *
                    func.coalesce(OrderDetail.quantity, 0)
                )
            ).join(
                OrderDetail, OrderDetail.product_id == Product.id
            ).join(
                Order, Order.id == OrderDetail.order_id
            ).filter(
                Product.is_active == 1
            ).scalar() or 0
            actual_sold_purchase_amount = float(actual_sold_purchase_amount)

            # 已售利润
            actual_sold_profit = actual_sold_amount - actual_sold_purchase_amount
            actual_sold_profit_rate = round(
                (actual_sold_profit / actual_sold_purchase_amount * 100) if actual_sold_purchase_amount > 0 else 0, 2
            )

            return True, {
                'total_style_count': total_style_count,
                'total_piece_count': total_piece_count,
                'in_stock_style_count': in_stock_style_count,
                'in_stock_piece_count': in_stock_piece_count,
                'sold_style_count': sold_style_count,
                'sold_piece_count': sold_piece_count,
                'total_purchase_amount': round(total_purchase_amount, 2),
                'total_sale_amount': round(total_sale_amount, 2),
                'total_profit_amount': round(total_profit_amount, 2),
                'total_profit_rate': total_profit_rate,
                'actual_sold_amount': round(actual_sold_amount, 2),
                'actual_sold_purchase_amount': round(actual_sold_purchase_amount, 2),
                'actual_sold_profit': round(actual_sold_profit, 2),
                'actual_sold_profit_rate': actual_sold_profit_rate,
            }
        except Exception as e:
            return False, f'获取商品汇总统计失败: {str(e)}'
```

- [ ] **Step 3: 验证语法无误**

Run: `cd backend && python -c "from app.services.product_service import ProductService; print('OK')"`
Expected: `OK`

---

### Task 2: 后端 — 新增 `/dashboard-stats` 路由

**Files:**
- Modify: `backend/app/routes/products.py:70-81`

- [ ] **Step 1: 在 `/summary` 路由之后添加新路由**

在 `backend/app/routes/products.py` 第 81 行之后（`get_product_summary` 函数结束之后）追加：

```python
@products_bp.route('/dashboard-stats', methods=['GET'])
def get_dashboard_stats():
    """
    商品管理页汇总统计（14个指标）
    GET /api/v1/products/dashboard-stats
    """
    success, result = ProductService.get_dashboard_stats()
    if success:
        return success_response(result)
    else:
        return error_response(result)
```

- [ ] **Step 2: 验证路由注册无误**

Run: `cd backend && python -c "from app.routes.products import products_bp; print('OK')"`
Expected: `OK`

---

### Task 3: 前端 — 新增 API 调用函数

**Files:**
- Modify: `frontend/src/api/product.js:93`

- [ ] **Step 1: 在文件末尾追加函数**

在 `frontend/src/api/product.js` 最后（第 93 行 `}` 之后）追加：

```javascript
// 获取商品管理页汇总统计
export function getProductDashboardStats() {
  return request({
    url: '/products/dashboard-stats',
    method: 'get',
  })
}
```

---

### Task 4: 前端 — ProductList.vue 添加汇总数据加载逻辑

**Files:**
- Modify: `frontend/src/views/ProductList.vue:330` (import)
- Modify: `frontend/src/views/ProductList.vue:612-614` (onMounted)

- [ ] **Step 1: 修改 import 语句**

```javascript
// 当前第 330 行:
import { getProductList, createProduct, updateProduct, deleteProduct as deleteProductApi, exportSelectedProducts, generateStyleNo } from '@/api/product'

// 修改为:
import { getProductList, createProduct, updateProduct, deleteProduct as deleteProductApi, exportSelectedProducts, generateStyleNo, getProductDashboardStats } from '@/api/product'
```

- [ ] **Step 2: 添加 dashboardStats 响应式数据**

在第 356 行 `const selectedProducts = ref([])` 之后添加：

```javascript
const dashboardStats = ref({
  total_style_count: 0,
  total_piece_count: 0,
  in_stock_style_count: 0,
  in_stock_piece_count: 0,
  sold_style_count: 0,
  sold_piece_count: 0,
  total_purchase_amount: 0,
  total_sale_amount: 0,
  total_profit_amount: 0,
  total_profit_rate: 0,
  actual_sold_amount: 0,
  actual_sold_purchase_amount: 0,
  actual_sold_profit: 0,
  actual_sold_profit_rate: 0,
})
```

- [ ] **Step 3: 添加加载函数**

在 `loadProducts` 函数之前添加：

```javascript
const loadDashboardStats = async () => {
  try {
    const res = await getProductDashboardStats()
    dashboardStats.value = res.data
  } catch (error) {
    console.error('加载汇总统计失败:', error)
  }
}
```

- [ ] **Step 4: 在 onMounted 中调用**

```javascript
// 当前第 612-614 行:
onMounted(() => {
  loadProducts()
})

// 修改为:
onMounted(() => {
  loadDashboardStats()
  loadProducts()
})
```

---

### Task 5: 前端 — ProductList.vue 添加汇总卡片模板

**Files:**
- Modify: `frontend/src/views/ProductList.vue:27` (template)

- [ ] **Step 1: 在搜索栏上方插入汇总区域**

在第 26 行 `</div>`（page-header 结束）和第 27 行 `<!-- 搜索栏 -->` 之间插入：

```html
    <!-- 汇总统计 -->
    <div class="dashboard-stats">
      <div class="stats-group">
        <div class="stats-group-title">商品概览</div>
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.total_style_count }}</div>
            <div class="stat-label">总商品款数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.total_piece_count }}</div>
            <div class="stat-label">总商品件数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.in_stock_style_count }}</div>
            <div class="stat-label">总在库款数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.in_stock_piece_count }}</div>
            <div class="stat-label">总在库件数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.sold_style_count }}</div>
            <div class="stat-label">总销售款数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.sold_piece_count }}</div>
            <div class="stat-label">总销售件数</div>
          </div>
        </div>
      </div>
      <div class="stats-group">
        <div class="stats-group-title">销售分析（按售价）</div>
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value">¥{{ dashboardStats.total_purchase_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总进货金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value sale">¥{{ dashboardStats.total_sale_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总销售金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" :class="dashboardStats.total_profit_amount >= 0 ? 'profit' : 'loss'">¥{{ dashboardStats.total_profit_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总利润金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" :class="dashboardStats.total_profit_rate >= 0 ? 'profit' : 'loss'">{{ dashboardStats.total_profit_rate }}%</div>
            <div class="stat-label">总利润率</div>
          </div>
        </div>
      </div>
      <div class="stats-group">
        <div class="stats-group-title">实际成交</div>
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value sale">¥{{ dashboardStats.actual_sold_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总已售金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">¥{{ dashboardStats.actual_sold_purchase_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总已售进货金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" :class="dashboardStats.actual_sold_profit >= 0 ? 'profit' : 'loss'">¥{{ dashboardStats.actual_sold_profit?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总已售利润</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" :class="dashboardStats.actual_sold_profit_rate >= 0 ? 'profit' : 'loss'">{{ dashboardStats.actual_sold_profit_rate }}%</div>
            <div class="stat-label">总已售利润率</div>
          </div>
        </div>
      </div>
    </div>
```

---

### Task 6: 前端 — ProductList.vue 添加汇总卡片样式

**Files:**
- Modify: `frontend/src/views/ProductList.vue` (style section, after `.search-bar` styles around line 680)

- [ ] **Step 1: 在 `</style>` 之前追加样式**

在 `</style>` 标签之前追加：

```css
.dashboard-stats {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
  flex-wrap: wrap;
}

.stats-group {
  flex: 1;
  min-width: 280px;
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--space-md);
}

.stats-group-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: var(--space-sm);
  letter-spacing: 0.5px;
}

.stats-cards {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.stat-card {
  flex: 1;
  min-width: 80px;
  text-align: center;
  padding: var(--space-sm) var(--space-xs);
}

.stat-value {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-text-primary);
  font-family: var(--font-display);
  line-height: 1.3;
}

.stat-value.sale {
  color: var(--color-success);
}

.stat-value.profit {
  color: var(--color-success);
}

.stat-value.loss {
  color: var(--color-danger);
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-muted);
  margin-top: 2px;
}
```

---

### Task 7: 启动验证

- [ ] **Step 1: 启动后端并验证接口**

Run: `cd backend && python run.py &` (后台启动)
然后: `curl http://localhost:16601/api/v1/products/dashboard-stats`
Expected: 返回包含 14 个指标的 JSON

- [ ] **Step 2: 启动前端并验证页面**

Run: `cd frontend && npm run dev`
浏览器打开商品管理页，确认搜索栏上方显示 3 组汇总卡片。

- [ ] **Step 3: 提交代码**

```bash
git add backend/app/services/product_service.py backend/app/routes/products.py frontend/src/api/product.js frontend/src/views/ProductList.vue
git commit -m "feat: 商品管理页新增汇总统计区域 (14个指标)"
```
