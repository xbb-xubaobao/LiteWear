<template>
  <div class="dashboard-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon">◈</span>
        数据看板
      </h1>
    </div>

    <!-- 统计卡片 -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-label">库存总量</div>
        <div class="stat-value">{{ summary.inventory?.total_stock || 0 }}</div>
        <div class="stat-desc">{{ summary.inventory?.total_products || 0 }} 种商品</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">今日销售额</div>
        <div class="stat-value">¥{{ formatMoney(summary.today?.sales) }}</div>
        <div class="stat-desc">{{ summary.today?.order_count || 0 }} 笔订单</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">本月销售额</div>
        <div class="stat-value">¥{{ formatMoney(summary.month?.sales) }}</div>
        <div class="stat-desc">{{ summary.month?.order_count || 0 }} 笔订单</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">本月毛利率</div>
        <div class="stat-value">{{ summary.month?.profit_rate || 0 }}%</div>
        <div class="stat-desc">利润 ¥{{ formatMoney(summary.month?.profit) }}</div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div class="chart-row">
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">库存分布</h3>
        </div>
        <div ref="inventoryChart" class="chart-body"></div>
      </div>
      <div class="chart-card">
        <div class="chart-header">
          <h3 class="chart-title">销售趋势</h3>
        </div>
        <div ref="salesChart" class="chart-body"></div>
      </div>
    </div>

    <!-- 快捷操作 -->
    <div class="quick-actions">
      <h3 class="section-title">快捷操作</h3>
      <div class="action-grid">
        <router-link to="/products/import" class="action-card">
          <span class="action-icon">↑</span>
          <span class="action-label">商品导入</span>
        </router-link>
        <router-link to="/products" class="action-card">
          <span class="action-icon">+</span>
          <span class="action-label">新增商品</span>
        </router-link>
        <button class="action-card" @click="handleExport">
          <span class="action-icon">↓</span>
          <span class="action-label">导出标签</span>
        </button>
        <router-link to="/orders" class="action-card">
          <span class="action-icon">≡</span>
          <span class="action-label">订单查询</span>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import { getDashboardSummary } from '@/api/report'
import { exportProducts } from '@/api/product'

const summary = ref({})
const inventoryChart = ref(null)
const salesChart = ref(null)

const formatMoney = (value) => {
  return (value || 0).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const loadSummary = async () => {
  try {
    const res = await getDashboardSummary()
    summary.value = res.data
  } catch (error) {
    console.error('加载看板数据失败:', error)
  }
}

const initCharts = async () => {
  await nextTick()

  // 库存分布图
  if (inventoryChart.value) {
    const chart1 = echarts.init(inventoryChart.value)
    chart1.setOption({
      tooltip: { trigger: 'item' },
      color: ['#C8A45C', '#E8E6E1'],
      series: [{
        type: 'pie',
        radius: ['45%', '75%'],
        center: ['50%', '50%'],
        label: {
          show: true,
          position: 'outside',
          formatter: '{b}: {c}',
          fontSize: 12,
          color: '#6B6B6B'
        },
        data: [
          { value: summary.value.inventory?.total_stock || 0, name: '在库' },
          { value: summary.value.inventory?.total_sold || 0, name: '已售' },
        ],
      }],
    })
  }

  // 销售趋势图
  if (salesChart.value) {
    const chart2 = echarts.init(salesChart.value)
    chart2.setOption({
      tooltip: { trigger: 'axis' },
      color: ['#C8A45C'],
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: ['1月', '2月', '3月', '4月', '5月', '6月'],
        axisLine: { lineStyle: { color: '#E8E6E1' } },
        axisLabel: { color: '#9B9B9B' }
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        splitLine: { lineStyle: { color: '#F0EEEA' } },
        axisLabel: { color: '#9B9B9B' }
      },
      series: [{
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 3 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(200, 164, 92, 0.3)' },
            { offset: 1, color: 'rgba(200, 164, 92, 0)' }
          ])
        },
        data: [0, 0, summary.value.month?.sales || 0, 0, 0, 0],
      }],
    })
  }
}

const handleExport = async () => {
  try {
    const res = await exportProducts('label')
    const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '商品标签数据.xlsx'
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  loadSummary().then(() => {
    initCharts()
  })
})
</script>

<style scoped>
.dashboard-page {
  animation: fadeIn 0.4s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  margin-bottom: var(--space-xl);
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
  transition: all var(--transition-base);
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

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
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
  line-height: 1.2;
}

.stat-desc {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: var(--space-sm);
}

.chart-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.chart-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.chart-header {
  padding: var(--space-lg) var(--space-xl);
  border-bottom: 1px solid var(--color-border);
}

.chart-title {
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.chart-body {
  height: 300px;
  padding: var(--space-lg);
}

.section-title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--space-lg);
}

.quick-actions {
  margin-top: var(--space-xl);
}

.action-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: var(--space-lg);
}

.action-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-md);
  padding: var(--space-xl);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  cursor: pointer;
  text-decoration: none;
  transition: all var(--transition-base);
}

.action-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--color-accent);
}

.action-icon {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, var(--color-accent-light), transparent);
  border-radius: var(--radius-md);
  color: var(--color-accent);
  font-size: 20px;
  transition: all var(--transition-base);
}

.action-card:hover .action-icon {
  background: linear-gradient(135deg, var(--color-accent), var(--color-accent-dark));
  color: white;
}

.action-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
}

@media (max-width: 1200px) {
  .stat-grid,
  .action-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .chart-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .stat-grid,
  .action-grid {
    grid-template-columns: 1fr;
  }
}
</style>
