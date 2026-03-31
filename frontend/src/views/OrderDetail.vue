<template>
  <div class="order-detail">
    <div class="page-header">
      <h2 class="page-title">订单详情</h2>
      <el-button @click="$router.push('/orders')">
        <el-icon><ArrowLeft /></el-icon>返回订单列表
      </el-button>
    </div>

    <el-loading v-loading="loading">
      <el-card shadow="never" v-if="order">
        <template #header>
          <span>订单信息</span>
        </template>

        <el-descriptions :column="3" border>
          <el-descriptions-item label="订单号">{{ order.order_no }}</el-descriptions-item>
          <el-descriptions-item label="下单时间">{{ order.created_at }}</el-descriptions-item>
          <el-descriptions-item label="操作员">{{ order.created_by }}</el-descriptions-item>
          <el-descriptions-item label="订单金额">¥{{ order.total_amount?.toFixed(2) }}</el-descriptions-item>
          <el-descriptions-item label="优惠金额">¥{{ order.discount_amount?.toFixed(2) }}</el-descriptions-item>
          <el-descriptions-item label="实收金额">
            <el-tag type="success">¥{{ order.final_amount?.toFixed(2) }}</el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="order.payment_status === '已确认' ? 'success' : 'info'">
              {{ order.payment_status }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <el-card shadow="never" style="margin-top: 20px;" v-if="order?.details?.length">
        <template #header>
          <div class="card-header">
            <span>订单明细</span>
            <el-button size="small" type="primary" @click="showAdjustDialog('order')">整单折扣</el-button>
          </div>
        </template>

        <el-table :data="order.details" stripe border>
          <el-table-column prop="barcode" label="条码" width="140" />
          <el-table-column prop="product_name" label="商品名称" min-width="150" />
          <el-table-column prop="product_style_no" label="款号" width="120" />
          <el-table-column prop="product_color" label="颜色" width="80" />
          <el-table-column prop="product_size" label="尺码" width="80" />
          <el-table-column prop="quantity" label="数量" width="80" />
          <el-table-column prop="unit_price" label="单价" width="100">
            <template #default="{ row }">¥{{ row.unit_price?.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="subtotal" label="小计" width="100">
            <template #default="{ row }">¥{{ row.subtotal?.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="120" fixed="right">
            <template #default="{ row }">
              <el-button size="small" @click="showAdjustDialog('item', row)">改价</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <el-card shadow="never" style="margin-top: 20px;" v-if="order?.price_adjustments?.length">
        <template #header>
          <span>价格调整记录</span>
        </template>

        <el-table :data="order.price_adjustments" stripe border>
          <el-table-column prop="created_at" label="调整时间" width="180" />
          <el-table-column prop="adjustment_type" label="调整类型" width="120" />
          <el-table-column prop="original_price" label="原价" width="100">
            <template #default="{ row }">¥{{ row.original_price?.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="adjusted_price" label="调整后" width="100">
            <template #default="{ row }">¥{{ row.adjusted_price?.toFixed(2) }}</template>
          </el-table-column>
          <el-table-column prop="reason" label="原因" min-width="150" />
        </el-table>
      </el-card>
    </el-loading>

    <!-- 价格调整对话框 -->
    <el-dialog v-model="adjustDialogVisible" title="价格调整" width="500px" destroy-on-close>
      <el-form :model="adjustForm" label-width="100px">
        <el-form-item label="调整类型">
          <el-input :value="adjustForm.type === 'item' ? '单品改价' : '整单折扣'" disabled />
        </el-form-item>
        <el-form-item v-if="adjustForm.type === 'item'" label="商品">
          <el-input :value="adjustForm.productInfo" disabled />
        </el-form-item>
        <el-form-item :label="adjustForm.type === 'item' ? '新单价' : '优惠金额'">
          <el-input-number v-model="adjustForm.newPrice" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="调整原因">
          <el-input v-model="adjustForm.reason" type="textarea" placeholder="请输入调整原因" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="adjustDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAdjust" :loading="adjusting">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getOrderDetail, adjustOrderPrice } from '@/api/order'

const route = useRoute()

const order = ref(null)
const loading = ref(false)

const adjustDialogVisible = ref(false)
const adjusting = ref(false)
const adjustForm = ref({
  type: 'item',
  detailId: null,
  productInfo: '',
  newPrice: 0,
  reason: '',
})

const loadOrder = async () => {
  loading.value = true
  try {
    const res = await getOrderDetail(route.params.id)
    order.value = res.data
  } catch (error) {
    ElMessage.error('加载订单详情失败')
  } finally {
    loading.value = false
  }
}

const showAdjustDialog = (type, detail = null) => {
  adjustForm.value = {
    type,
    detailId: detail?.id || null,
    productInfo: detail ? `${detail.barcode} - ${detail.product_name}` : '',
    newPrice: type === 'item' ? detail?.unit_price : 0,
    reason: '',
  }
  adjustDialogVisible.value = true
}

const submitAdjust = async () => {
  adjusting.value = true
  try {
    const data = {
      adjustment_type: adjustForm.value.type,
      adjustment_data: {
        reason: adjustForm.value.reason,
      },
    }

    if (adjustForm.value.type === 'item') {
      data.adjustment_data.order_detail_id = adjustForm.value.detailId
      data.adjustment_data.new_price = adjustForm.value.newPrice
    } else {
      data.adjustment_data.discount_amount = adjustForm.value.newPrice
    }

    await adjustOrderPrice(route.params.id, data)
    ElMessage.success('价格调整成功')
    adjustDialogVisible.value = false
    loadOrder()
  } catch (error) {
    ElMessage.error('价格调整失败: ' + (error.message || '未知错误'))
  } finally {
    adjusting.value = false
  }
}

onMounted(() => {
  loadOrder()
})
</script>

<style scoped>
.order-detail {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>
