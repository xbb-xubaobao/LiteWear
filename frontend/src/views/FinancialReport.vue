<template>
  <div class="financial-report">
    <div class="page-header">
      <h2 class="page-title">财务报表</h2>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-date-picker
        v-model="selectedMonth"
        type="month"
        placeholder="选择月份"
        format="YYYY-MM"
        value-format="YYYY-MM"
      />
      <el-button type="primary" @click="loadReport">查询</el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stat-cards" v-if="summary">
      <div class="stat-card">
        <div class="stat-card-title">销售额</div>
        <div class="stat-card-value">¥{{ formatMoney(summary.total_sales) }}</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-card-title">进货成本</div>
        <div class="stat-card-value">¥{{ formatMoney(summary.total_cost) }}</div>
      </div>
      <div class="stat-card success">
        <div class="stat-card-title">毛利润</div>
        <div class="stat-card-value">¥{{ formatMoney(summary.gross_profit) }}</div>
      </div>
      <div class="stat-card info">
        <div class="stat-card-title">毛利率</div>
        <div class="stat-card-value">{{ summary.profit_rate }}%</div>
      </div>
    </div>

    <!-- 图表 -->
    <el-card shadow="never" v-if="dailySales.length">
      <template #header>
        <span>日销售趋势</span>
      </template>
      <div ref="salesChart" style="height: 400px;"></div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import { getFinancialReport } from '@/api/report'

const summary = ref(null)
const dailySales = ref([])
const loading = ref(false)
const selectedMonth = ref('')
const salesChart = ref(null)

const formatMoney = (value) => {
  return (value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const loadReport = async () => {
  if (!selectedMonth.value) {
    ElMessage.warning('请选择月份')
    return
  }

  loading.value = true
  try {
    const [year, month] = selectedMonth.value.split('-')
    const res = await getFinancialReport({
      year: parseInt(year),
      month: parseInt(month),
    })
    summary.value = res.data.summary
    dailySales.value = res.data.daily_sales || []
    initChart()
  } catch (error) {
    ElMessage.error('加载财务报表失败')
  } finally {
    loading.value = false
  }
}

const initChart = async () => {
  await nextTick()
  if (!salesChart.value || !dailySales.value.length) return

  const chart = echarts.init(salesChart.value)
  chart.setOption({
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: dailySales.value.map(d => `${d.day}日`),
    },
    yAxis: [
      { type: 'value', name: '销售额' },
      { type: 'value', name: '订单数' },
    ],
    series: [
      {
        name: '销售额',
        type: 'bar',
        data: dailySales.value.map(d => d.amount),
      },
      {
        name: '订单数',
        type: 'line',
        yAxisIndex: 1,
        data: dailySales.value.map(d => d.count),
      },
    ],
  })
}

onMounted(() => {
  // 默认显示本月
  const now = new Date()
  selectedMonth.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  loadReport()
})
</script>

<style scoped>
.financial-report {
  padding: 20px;
}
</style>
