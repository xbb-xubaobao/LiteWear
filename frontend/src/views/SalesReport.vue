<template>
  <div class="sales-report">
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon">▥</span>
        销售报表
      </h1>
    </div>

    <div class="search-bar">
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        class="date-picker"
      />
      <el-button type="primary" @click="loadReport">查询</el-button>
    </div>

    <div class="stat-grid" v-if="summary">
      <div class="stat-card">
        <div class="stat-label">销售总额</div>
        <div class="stat-value">¥{{ formatMoney(summary.total_amount) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">销售数量</div>
        <div class="stat-value">{{ summary.total_quantity }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">订单数</div>
        <div class="stat-value">{{ summary.order_count }}</div>
      </div>
    </div>

    <div class="table-wrapper">
      <el-table :data="reportData" v-loading="loading" stripe border>
        <el-table-column prop="order_no" label="订单号" width="140" />
        <el-table-column prop="order_time" label="下单时间" width="180" />
        <el-table-column prop="barcode" label="条码" width="140" />
        <el-table-column prop="product_name" label="商品名称" min-width="150" />
        <el-table-column prop="style_no" label="款号" width="100" />
        <el-table-column prop="color" label="颜色" width="80" />
        <el-table-column prop="size" label="尺码" width="80" />
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column prop="unit_price" label="单价" width="100">
          <template #default="{ row }">¥{{ row.unit_price?.toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="subtotal" label="小计" width="100">
          <template #default="{ row }">¥{{ row.subtotal?.toFixed(2) }}</template>
        </el-table-column>
      </el-table>
    </div>

    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next"
        @size-change="loadReport"
        @current-change="loadReport"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getSalesReport } from '@/api/report'

const reportData = ref([])
const summary = ref(null)
const loading = ref(false)
const dateRange = ref([])
const currentPage = ref(1)
const pageSize = ref(50)
const total = ref(0)

const formatMoney = (value) => {
  return (value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const loadReport = async () => {
  if (!dateRange.value || dateRange.value.length !== 2) {
    ElMessage.warning('请选择日期范围')
    return
  }

  loading.value = true
  try {
    const res = await getSalesReport({
      start_date: dateRange.value[0],
      end_date: dateRange.value[1],
      page: currentPage.value,
      size: pageSize.value,
    })
    reportData.value = res.data.items
    summary.value = res.data.summary
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('加载销售报表失败')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  dateRange.value = [
    firstDay.toISOString().split('T')[0],
    lastDay.toISOString().split('T')[0],
  ]
  loadReport()
})
</script>

<style scoped>
.sales-report {
  animation: fadeIn 0.4s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  margin-bottom: var(--space-xl);
  padding-bottom: var(--space-lg);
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
  background: linear-gradient(135deg, var(--color-accent-light), transparent);
  border-radius: var(--radius-md);
  color: var(--color-accent);
  font-size: 20px;
}

.search-bar {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
  padding: var(--space-lg);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
}

.date-picker {
  width: 260px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.stat-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  border: 1px solid var(--color-border);
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--color-accent), transparent);
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: var(--space-sm);
}

.stat-value {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.table-wrapper {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  padding: var(--space-xl);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  margin-top: var(--space-lg);
}
</style>
