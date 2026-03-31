<template>
  <div class="dashboard">
    <h2 class="page-title">数据看板</h2>

    <!-- 统计卡片 -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="stat-card-title">库存总量</div>
        <div class="stat-card-value">{{ summary.inventory?.total_stock || 0 }}</div>
        <div class="stat-card-desc">商品种类: {{ summary.inventory?.total_products || 0 }}</div>
      </div>
      <div class="stat-card success">
        <div class="stat-card-title">今日销售额</div>
        <div class="stat-card-value">¥{{ formatMoney(summary.today?.sales) }}</div>
        <div class="stat-card-desc">订单数: {{ summary.today?.order_count || 0 }}</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-card-title">本月销售额</div>
        <div class="stat-card-value">¥{{ formatMoney(summary.month?.sales) }}</div>
        <div class="stat-card-desc">订单数: {{ summary.month?.order_count || 0 }}</div>
      </div>
      <div class="stat-card info">
        <div class="stat-card-title">本月毛利率</div>
        <div class="stat-card-value">{{ summary.month?.profit_rate || 0 }}%</div>
        <div class="stat-card-desc">毛利润: ¥{{ formatMoney(summary.month?.profit) }}</div>
      </div>
    </div>

    <!-- 图表区域 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <div class="chart-container">
          <h3>库存分布</h3>
          <div ref="inventoryChart" class="chart"></div>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="chart-container">
          <h3>销售趋势</h3>
          <div ref="salesChart" class="chart"></div>
        </div>
      </el-col>
    </el-row>

    <!-- 快捷操作 -->
    <div class="quick-actions">
      <h3>快捷操作</h3>
      <el-row :gutter="20">
        <el-col :span="6">
          <el-card shadow="hover" @click="$router.push('/products/import')">
            <el-icon :size="40" color="#409eff"><Upload /></el-icon>
            <p>商品导入</p>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" @click="$router.push('/products')">
            <el-icon :size="40" color="#67c23a"><Plus /></el-icon>
            <p>新增商品</p>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" @click="handleExport">
            <el-icon :size="40" color="#e6a23c"><Download /></el-icon>
            <p>导出标签</p>
          </el-card>
        </el-col>
        <el-col :span="6">
          <el-card shadow="hover" @click="$router.push('/orders')">
            <el-icon :size="40" color="#f56c6c"><List /></el-icon>
            <p>订单查询</p>
          </el-card>
        </el-col>
      </el-row>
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
      series: [{
        type: 'pie',
        radius: ['40%', '70%'],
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
      xAxis: {
        type: 'category',
        data: ['1月', '2月', '3月', '4月', '5月', '6月'],
      },
      yAxis: { type: 'value' },
      series: [{
        type: 'line',
        smooth: true,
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
.dashboard {
  padding: 20px;
}

.page-title {
  margin-bottom: 20px;
  font-size: 20px;
  color: #303133;
}

.chart-container {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
}

.chart-container h3 {
  margin-bottom: 16px;
  font-size: 16px;
  color: #606266;
}

.chart {
  height: 300px;
}

.quick-actions {
  margin-top: 20px;
}

.quick-actions h3 {
  margin-bottom: 16px;
  font-size: 16px;
  color: #606266;
}

.quick-actions .el-card {
  text-align: center;
  cursor: pointer;
  transition: transform 0.3s;
}

.quick-actions .el-card:hover {
  transform: translateY(-4px);
}

.quick-actions p {
  margin-top: 12px;
  color: #606266;
}
</style>
