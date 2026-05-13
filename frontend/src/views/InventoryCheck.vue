<template>
  <div class="inventory-page">
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon"><el-icon><Box /></el-icon></span>
        库存管理
      </h1>
      <div class="page-actions">
        <el-button type="primary" @click="handleExport">
          <el-icon><Download /></el-icon>导出盘点表
        </el-button>
      </div>
    </div>

    <div class="search-bar">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索商品名称/款号/条码"
        clearable
        class="search-input"
        @keyup.enter="loadInventory"
      />
      <el-button type="primary" @click="loadInventory">
        <el-icon><Search /></el-icon>搜索
      </el-button>
      <el-button @click="resetSearch" style="margin: 0">
        <el-icon><Refresh /></el-icon>重置
      </el-button>
    </div>

    <div class="table-wrapper">
      <el-table :data="inventoryList" v-loading="loading" stripe border>
        <el-table-column prop="product_style_no" label="款号" width="120" />
        <el-table-column prop="product_name" label="商品名称" min-width="180" show-overflow-tooltip />
        <el-table-column prop="product_barcode" label="条码" width="140" />
        <el-table-column prop="product_color" label="颜色" width="80" />
        <el-table-column prop="product_size" label="尺码" width="80" />
        <el-table-column prop="purchase_price" label="进货价" width="100">
          <template #default="{ row }">
            <span class="price-cell">¥{{ row.purchase_price?.toFixed(2) || '0.00' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="sale_price" label="销售价" width="100">
          <template #default="{ row }">
            <span class="price-cell">¥{{ row.sale_price?.toFixed(2) || '0.00' }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="stock_quantity" label="在库数量" width="100">
          <template #default="{ row }">
            <el-tag :type="row.stock_quantity > 0 ? 'success' : 'danger'">
              {{ row.stock_quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sold_quantity" label="已售数量" width="100">
          <template #default="{ row }">
            <el-tag :type="row.sold_quantity > 0 ? 'success' : 'info'">
              {{ row.sold_quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="总数量" width="100">
          <template #default="{ row }">
            <span class="total-quantity">{{ row.stock_quantity + row.sold_quantity }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="last_updated" label="最后更新" width="160" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <span class="action-btn action-edit" @click.stop="showAdjustDialog(row)">
                <el-icon><Edit /></el-icon> 调整库存
              </span>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="adjustDialogVisible" title="调整库存" width="500px" destroy-on-close>
      <el-form :model="adjustForm" label-width="100px">
        <el-form-item label="商品">
          <el-input :value="adjustForm.productName" disabled />
        </el-form-item>
        <el-form-item label="调整类型">
          <el-radio-group v-model="adjustForm.type">
            <el-radio label="in">入库（增加）</el-radio>
            <el-radio label="out">出库（减少）</el-radio>
            <el-radio label="set">直接设置</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item :label="adjustForm.type === 'set' ? '在库数量' : '数量'">
          <el-input-number v-model="adjustForm.quantity" :min="0" style="width: 100%" />
        </el-form-item>
        <el-form-item label="已售数量" v-if="adjustForm.type === 'set'">
          <el-input-number v-model="adjustForm.soldQuantity" :min="0" style="width: 100%" />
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
import { ElMessage } from 'element-plus'
import { Box, Search, Refresh, Download, Edit } from '@element-plus/icons-vue'
import { getInventoryCheckList, updateInventory, adjustInventory } from '@/api/inventory'
import { exportProducts } from '@/api/product'

const inventoryList = ref([])
const loading = ref(false)
const searchKeyword = ref('')

const adjustDialogVisible = ref(false)
const adjusting = ref(false)
const adjustForm = ref({
  productId: null,
  productName: '',
  type: 'in',
  quantity: 0,
  soldQuantity: 0,
})

const loadInventory = async () => {
  loading.value = true
  try {
    const res = await getInventoryCheckList(searchKeyword.value)
    inventoryList.value = res.data
  } catch (error) {
    ElMessage.error('加载库存列表失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchKeyword.value = ''
  loadInventory()
}

const showAdjustDialog = (row) => {
  adjustForm.value = {
    productId: row.product_id,
    productName: `${row.product_barcode} - ${row.product_name}`,
    type: 'in',
    quantity: 0,
    soldQuantity: row.sold_quantity,
  }
  adjustDialogVisible.value = true
}

const submitAdjust = async () => {
  adjusting.value = true
  try {
    if (adjustForm.value.type === 'set') {
      await adjustInventory({
        product_id: adjustForm.value.productId,
        stock_quantity: adjustForm.value.quantity,
        sold_quantity: adjustForm.value.soldQuantity,
      })
    } else {
      await updateInventory({
        product_id: adjustForm.value.productId,
        quantity: adjustForm.value.quantity,
        type: adjustForm.value.type,
      })
    }
    ElMessage.success('库存调整成功')
    adjustDialogVisible.value = false
    loadInventory()
  } catch (error) {
    ElMessage.error('库存调整失败')
  } finally {
    adjusting.value = false
  }
}

const handleExport = async () => {
  try {
    const res = await exportProducts('inventory')
    const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '库存盘点表.xlsx'
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  loadInventory()
})
</script>

<style scoped>
.inventory-page {
  animation: fadeIn 0.4s ease-out;
}

.inventory-page :deep(.el-button .el-icon) {
  margin-right: 6px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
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

.search-input {
  width: 320px;
}

.table-wrapper {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.total-quantity {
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

.action-edit {
  color: #3b82f6;
  background: rgba(59, 130, 246, 0.06);
}

.action-edit:hover {
  background: rgba(59, 130, 246, 0.15);
  color: #3b82f6;
}

.price-cell {
  font-size: 14px;
}

.inventory-page :deep(.el-tag) {
  --el-tag-font-size: 14px;
}
</style>
