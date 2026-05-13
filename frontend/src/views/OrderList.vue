<template>
  <div class="orders-page">
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon"><el-icon><List /></el-icon></span>
        订单管理
      </h1>
    </div>

    <div class="search-bar">
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        start-placeholder="下单时间起"
        end-placeholder="下单时间止"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        :shortcuts="dateShortcuts"
        class="date-picker"
        @calendar-change="activeQuickDate = ''"
      />
      <div class="quick-date-btns">
        <span
          v-for="item in quickDateOptions"
          :key="item.label"
          class="quick-date-btn"
          :class="{ active: activeQuickDate === item.label }"
          @click="handleQuickDate(item)"
        >{{ item.label }}</span>
      </div>
      <el-input
        v-model="searchOrderNo"
        placeholder="订单号"
        clearable
        class="order-input"
      />
      <el-button type="primary" @click="handleSearch">
        <el-icon><Search /></el-icon>搜索
      </el-button>
      <el-button @click="resetSearch" style="margin: 0">
        <el-icon><Refresh /></el-icon>重置
      </el-button>
    </div>

    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">订单数量</div>
        <div class="stat-value">{{ stats.total_orders }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">收入订单数量</div>
        <div class="stat-value">{{ stats.revenue_orders }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">订单总件数</div>
        <div class="stat-value">{{ stats.total_quantity }}</div>
      </div>
       <div class="stat-card">
        <div class="stat-label">总进货金额</div>
        <div class="stat-value">¥{{ formatMoney(stats.total_purchase_cost) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">总实收金额</div>
        <div class="stat-value price">¥{{ formatMoney(stats.total_revenue) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">总利润金额</div>
        <div class="stat-value loss">¥{{ formatMoney(stats.total_profit) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">总利润率</div>
        <div class="stat-value">{{ stats.total_profit_rate }}%</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">总毛利率</div>
        <div class="stat-value">{{ stats.total_gross_margin }}%</div>
      </div>
    </div>

    <div class="table-wrapper">
      <el-table :data="orders" v-loading="loading" stripe border>
        <el-table-column prop="order_no" label="订单号" width="130" />
        <el-table-column prop="created_at" label="下单时间" width="150" />
        <el-table-column prop="customer_name" label="客户名" width="100" />
        <el-table-column prop="item_count" label="款数" width="50" />
        <el-table-column prop="total_quantity" label="件数" width="50" />
        <el-table-column prop="total_amount" label="订单金额" width="100">
          <template #default="{ row }">
            <span class="table-wrapper-price">¥{{ row.total_amount?.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="discount_amount" label="优惠金额" width="90">
          <template #default="{ row }">
            <span v-if="row.discount_amount" class="table-wrapper-discount">¥{{ row.discount_amount.toFixed(2) }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="final_amount" label="实收金额" width="110">
          <template #default="{ row }">
            <el-tag type="success" class="final-amount-tag">
              ¥{{ row.final_amount?.toFixed(2) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="purchase_cost" label="进货金额" width="90">
          <template #default="{ row }">
            <span class="table-wrapper-cost">¥{{ row.purchase_cost?.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="利润金额" width="90">
          <template #default="{ row }">
            <span :class="getProfit(row) >= 0 ? 'table-wrapper-loss' : 'table-wrapper-loss'">
              ¥{{ getProfit(row).toFixed(2) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="利润率" width="75">
          <template #default="{ row }">
            <span class="table-wrapper-cost"> {{ getProfitRate(row) }}%</span>
          </template>
        </el-table-column>
        <el-table-column label="毛利率" width="75">
          <template #default="{ row }">
            <span class="table-wrapper-cost"> {{ getGrossMargin(row) }}%</span>
          </template>
        </el-table-column>
        <el-table-column prop="payment_status" label="支付状态" width="110">
          <template #default="{ row }">
            <el-tag :type="paymentStatusTagType(row.payment_status)" class="payment-status-tag">
              {{ paymentStatusLabel(row.payment_status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="order_status" label="订单状态" width="90">
          <template #default="{ row }">
            <el-tag :type="orderStatusTagType(row.order_status)" class="order-status-tag">
              {{ orderStatusLabel(row.order_status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="contact_phone" label="联系方式" width="105" />
        <el-table-column prop="express_no" label="快递单号" width="160" />
        <el-table-column prop="remarks" label="备注" min-width="140" show-overflow-tooltip />
        <el-table-column prop="created_by" label="操作员" width="90" />
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <span class="action-btn action-view" @click="viewDetail(row)">
                <el-icon><View /></el-icon> 查看详情
              </span>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadOrders"
        @current-change="loadOrders"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { List, Search, Refresh, View } from '@element-plus/icons-vue'
import { getOrderList, getOrderStatistics } from '@/api/order'
import { dateShortcuts } from '@/utils/dateShortcuts'

const router = useRouter()

const orders = ref([])
const loading = ref(false)
const dateRange = ref([])
const searchOrderNo = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const activeQuickDate = ref('')

const stats = ref({
  total_orders: 0,
  revenue_orders: 0,
  total_quantity: 0,
  total_revenue: 0,
  total_purchase_cost: 0,
  total_profit: 0,
  total_profit_rate: 0,
  total_gross_margin: 0,
})

const formatMoney = (value) => {
  return (value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const getProfit = (row) => {
  return (row.final_amount || 0) - (row.purchase_cost || 0)
}

const getProfitRate = (row) => {
  const cost = row.purchase_cost || 0
  if (cost <= 0) return '0.0'
  return ((getProfit(row) / cost) * 100).toFixed(1)
}

const getGrossMargin = (row) => {
  const revenue = row.final_amount || 0
  if (revenue <= 0) return '0.0'
  return ((getProfit(row) / revenue) * 100).toFixed(1)
}

const quickDateOptions = [
  { label: '今天', days: 0 },
  { label: '昨天', days: -1 },
  { label: '前天', days: -2 },
  { label: '三天', days: 2 },
  { label: '七天', days: 6 },
  { label: '本周', type: 'week' },
  { label: '本月', type: 'month' },
  { label: '上月', type: 'lastMonth' },
]

const formatDate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const handleQuickDate = (item) => {
  const today = new Date()
  let start, end

  if (item.type === 'week') {
    const dayOfWeek = today.getDay() || 7
    start = new Date(today)
    start.setDate(today.getDate() - dayOfWeek + 1)
    end = today
  } else if (item.type === 'month') {
    start = new Date(today.getFullYear(), today.getMonth(), 1)
    end = today
  } else if (item.type === 'lastMonth') {
    start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
    end = new Date(today.getFullYear(), today.getMonth(), 0)
  } else if (item.days === 0) {
    start = today
    end = today
  } else if (item.days === -1) {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    start = yesterday
    end = yesterday
  } else {
    start = new Date()
    start.setDate(start.getDate() - (item.days - 1))
    end = today
  }

  dateRange.value = [formatDate(start), formatDate(end)]
  activeQuickDate.value = item.label
  currentPage.value = 1
  loadOrders()
  loadStats()
}

const paymentStatusMap = {
  unpaid: { label: '未支付', type: 'info' },
  paid: { label: '已支付', type: 'success' },
  partial: { label: '部分支付', type: 'warning' },
  refunded: { label: '退款', type: 'danger' },
}

const orderStatusMap = {
  confirmed: { label: '确认', type: 'primary' },
  shipped: { label: '发货', type: 'warning' },
  completed: { label: '完成', type: 'success' },
  cancelled: { label: '取消', type: 'info' },
}

const paymentStatusLabel = (status) => paymentStatusMap[status]?.label || status || '-'
const paymentStatusTagType = (status) => paymentStatusMap[status]?.type || 'info'
const orderStatusLabel = (status) => orderStatusMap[status]?.label || status || '-'
const orderStatusTagType = (status) => orderStatusMap[status]?.type || 'info'

const getSearchParams = () => {
  const params = {
    order_no: searchOrderNo.value,
  }
  if (dateRange.value?.length === 2) {
    params.start_date = dateRange.value[0]
    params.end_date = dateRange.value[1]
  }
  return params
}

const loadStats = async () => {
  try {
    const res = await getOrderStatistics(getSearchParams())
    stats.value = res.data
  } catch (error) {
    console.error('加载订单统计失败', error)
  }
}

const loadOrders = async () => {
  loading.value = true
  try {
    const params = {
      ...getSearchParams(),
      page: currentPage.value,
      size: pageSize.value,
    }
    const res = await getOrderList(params)
    orders.value = res.data.items
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('加载订单列表失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  currentPage.value = 1
  loadOrders()
  loadStats()
}

const resetSearch = () => {
  dateRange.value = []
  searchOrderNo.value = ''
  activeQuickDate.value = ''
  currentPage.value = 1
  loadOrders()
  loadStats()
}

const viewDetail = (row) => {
  router.push(`/orders/${row.id}`)
}

onMounted(() => {
  loadOrders()
  loadStats()
})
</script>

<style scoped>
.orders-page {
  animation: fadeIn 0.4s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  margin-bottom: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}

.page-title {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  color: var(--color-text-primary);
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.page-title-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-accent-light);
  border-radius: var(--radius-md);
  color: var(--color-accent);
  font-size: 20px;
}

.page-title-icon .el-icon {
  font-size: 20px;
}

.search-bar {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
  padding: var(--space-md);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
}

:deep(.date-picker) {
  width: 380px;
  flex: 0 0 auto;
}

.quick-date-btns {
  display: flex;
  gap: 4px;
  align-items: center;
  margin-left: -10px;
}

.quick-date-btn {
  display: inline-block;
  padding: 4px 14px;
  font-size: 12px;
  line-height: 20px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
  white-space: nowrap;
}

.quick-date-btn:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.quick-date-btn.active {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: #fff;
  font-weight: 600;
}

.order-input {
  width: 200px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: var(--space-md);
  margin-bottom: var(--space-md);
}

.stat-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  padding: 10px var(--space-md) 12px;
  border: 1px solid var(--color-border);
  transition: all var(--transition-base);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: var(--space-xs);
}

.stat-value {
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.stat-value.price {
  color: var(--color-success);
}

.stat-value.loss {
  color: var(--color-danger, #ef4444);
}

.stat-desc {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: var(--space-sm);
}

.table-wrapper {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.table-wrapper-price {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-success);
}

.table-wrapper-discount {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-danger, #ef4444);
}

.table-wrapper-cost {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.table-wrapper-profit {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-success);
}

.table-wrapper-loss {
  font-size: 14px;
  font-weight: 700;
  color: var(--color-danger, #ef4444);
}

.final-amount-tag {
  font-size: 14px;
  font-weight: 600;
}

.payment-status-tag {
  font-size: 14px;
  font-weight: 600;
}

.order-status-tag {
  font-size: 14px;
  font-weight: 600;
}

.action-btns {
  display: flex;
  align-items: center;
  margin-left: -5px;
  gap: 4px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 4px 8px;
  font-size: 13px;
  line-height: 18px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;
  user-select: none;
  white-space: nowrap;
}

.action-btn .el-icon {
  font-size: 13px;
}

.action-view {
  color: #3b82f6;
  background: rgba(59, 130, 246, 0.06);
}

.action-view:hover {
  background: rgba(59, 130, 246, 0.15);
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  padding: var(--space-md);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  margin-top: var(--space-md);
}

.orders-page :deep(.el-button .el-icon) {
  margin-right: 6px;
}
</style>
