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
        v-model="searchDate"
        type="date"
        placeholder="选择日期"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        class="date-input"
      />
      <el-input
        v-model="searchOrderNo"
        placeholder="订单号"
        clearable
        class="order-input"
      />
      <el-button type="primary" @click="loadOrders">搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
    </div>

    <div class="table-wrapper">
      <el-table :data="orders" v-loading="loading" stripe border>
        <el-table-column prop="order_no" label="订单号" width="160" />
        <el-table-column prop="created_at" label="下单时间" width="180" />
        <el-table-column prop="item_count" label="商品数量" width="100" />
        <el-table-column prop="total_amount" label="订单金额" width="120">
          <template #default="{ row }">
            <span class="price">¥{{ row.total_amount?.toFixed(2) }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="discount_amount" label="优惠金额" width="100">
          <template #default="{ row }">¥{{ row.discount_amount?.toFixed(2) }}</template>
        </el-table-column>
        <el-table-column prop="final_amount" label="实收金额" width="120">
          <template #default="{ row }">
            <el-tag type="success">¥{{ row.final_amount?.toFixed(2) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="payment_status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.payment_status === '已确认' ? 'success' : 'info'">
              {{ row.payment_status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_by" label="操作员" width="100" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="viewDetail(row)">查看详情</el-button>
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
import { List } from '@element-plus/icons-vue'
import { getOrderList } from '@/api/order'

const router = useRouter()

const orders = ref([])
const loading = ref(false)
const searchDate = ref('')
const searchOrderNo = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)

const loadOrders = async () => {
  loading.value = true
  try {
    const res = await getOrderList({
      page: currentPage.value,
      size: pageSize.value,
      date: searchDate.value,
      order_no: searchOrderNo.value,
    })
    orders.value = res.data.items
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('加载订单列表失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchDate.value = ''
  searchOrderNo.value = ''
  currentPage.value = 1
  loadOrders()
}

const viewDetail = (row) => {
  router.push(`/orders/${row.id}`)
}

onMounted(() => {
  loadOrders()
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

.date-input {
  width: 180px;
}

.order-input {
  width: 200px;
}

.table-wrapper {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.price {
  font-weight: 500;
  color: var(--color-success);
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
</style>
