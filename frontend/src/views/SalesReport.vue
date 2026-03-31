<template>
  <div class="sales-report">
    <div class="page-header">
      <h2 class="page-title">销售报表</h2>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        start-placeholder="开始日期"
        end-placeholder="结束日期"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        @change="loadReport"
      />
      <el-button type="primary" @click="loadReport">查询</el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stat-cards" v-if="summary">
      <div class="stat-card">
        <div class="stat-card-title">销售总额</div>
        <div class="stat-card-value">¥{{ formatMoney(summary.total_amount) }}</div>
      </div>
      <div class="stat-card success">
        <div class="stat-card-title">销售数量</div>
        <div class="stat-card-value">{{ summary.total_quantity }}</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-card-title">订单数</div>
        <div class="stat-card-value">{{ summary.order_count }}</div>
      </div>
    </div>

    <!-- 报表表格 -->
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

    <!-- 分页 -->
    <el-pagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :page-sizes="[20, 50, 100]"
      :total="total"
      layout="total, sizes, prev, pager, next"
      @size-change="loadReport"
      @current-change="loadReport"
      style="margin-top: 20px; justify-content: center;"
    />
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
  // 默认显示本月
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
  padding: 20px;
}
</style>
