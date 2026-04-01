<template>
  <div class="financial-report">
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon">▦</span>
        财务报表
      </h1>
    </div>

    <div class="search-bar">
      <el-date-picker
        v-model="selectedMonth"
        type="month"
        placeholder="选择月份"
        format="YYYY-MM"
        value-format="YYYY-MM"
        class="month-picker"
      />
      <el-button type="primary" @click="loadReport">查询</el-button>
    </div>

    <div class="stat-grid" v-if="summary">
      <div class="stat-card">
        <div class="stat-label">销售额</div>
        <div class="stat-value">¥{{ formatMoney(summary.total_sales) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">进货成本</div>
        <div class="stat-value">¥{{ formatMoney(summary.total_cost) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">毛利润</div>
        <div class="stat-value">¥{{ formatMoney(summary.gross_profit) }}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">毛利率</div>
        <div class="stat-value">{{ summary.profit_rate }}%</div>
      </div>
    </div>

    <div class="content-card" v-if="dailySales.length">
      <div class="chart-title">日销售趋势</div>
      <div ref="salesChart" class="chart-body"></div>
    </div>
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
    color: ['#C8A45C', '#5A7B9A'],
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: dailySales.value.map(d => `${d.day}日`),
      axisLine: { lineStyle: { color: '#E8E6E1' } },
      axisLabel: { color: '#9B9B9B' }
    },
    yAxis: [
      {
        type: 'value',
        name: '销售额',
        axisLine: { show: false },
        splitLine: { lineStyle: { color: '#F0EEEA' } },
        axisLabel: { color: '#9B9B9B' }
      },
      {
        type: 'value',
        name: '订单数',
        axisLine: { show: false },
        splitLine: { show: false },
        axisLabel: { color: '#9B9B9B' }
      }
    ],
    series: [
      {
        name: '销售额',
        type: 'bar',
        data: dailySales.value.map(d => d.amount),
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#C8A45C' },
            { offset: 1, color: '#A88A4A' }
          ])
        }
      },
      {
        name: '订单数',
        type: 'line',
        yAxisIndex: 1,
        data: dailySales.value.map(d => d.count),
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 3 }
      }
    ],
  })
}

onMounted(() => {
  const now = new Date()
  selectedMonth.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  loadReport()
})
</script>

<style scoped>
.financial-report {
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

.month-picker {
  width: 180px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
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

.content-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--space-xl);
}

.chart-title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--space-lg);
}

.chart-body {
  height: 400px;
}
</style>
