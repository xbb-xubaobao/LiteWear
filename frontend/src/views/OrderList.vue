<template>
  <div class="order-list">
    <div class="page-header">
      <h2 class="page-title">订单管理</h2>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-date-picker
        v-model="searchDate"
        type="date"
        placeholder="选择日期"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        clearable
      />
      <el-input
        v-model="searchOrderNo"
        placeholder="订单号"
        clearable
        style="width: 200px"
      />
      <el-button type="primary" @click="loadOrders">搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
    </div>

    <!-- 订单表格 -->
    <el-table :data="orders" v-loading="loading" stripe border>
      <el-table-column prop="order_no" label="订单号" width="160" />
      <el-table-column prop="created_at" label="下单时间" width="180" />
      <el-table-column prop="item_count" label="商品数量" width="100" />
      <el-table-column prop="total_amount" label="订单金额" width="120">
        <template #default="{ row }">¥{{ row.total_amount?.toFixed(2) }}</template>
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
          <el-button size="small" @click="viewDetail(row)">查看详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <el-pagination
      v-model:current-page="currentPage"
      v-model:page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]"
      :total="total"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="loadOrders"
      @current-change="loadOrders"
      style="margin-top: 20px; justify-content: center;"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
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
.order-list {
  padding: 20px;
}
</style>
