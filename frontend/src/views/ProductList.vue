<template>
  <div class="product-list">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="page-title">
        <el-icon><Goods /></el-icon>
        <span>商品管理</span>
      </div>
      <div class="header-actions">
        <el-button type="success" @click="$router.push('/products/import')">
          <el-icon><Upload /></el-icon>导入商品
        </el-button>
        <el-button type="primary" @click="handleExportSelected" :disabled="selectedProducts.length === 0">
          <el-icon><Download /></el-icon>导出Excel ({{ selectedProducts.length }})
        </el-button>
        <el-button @click="handleCopy" :disabled="selectedProducts.length !== 1">
          <el-icon><CopyDocument /></el-icon>复制
        </el-button>
        <el-button type="primary" @click="showAddDialog">
          <el-icon><Plus /></el-icon>新增商品
        </el-button>
      </div>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <el-input
        v-model="searchKeyword"
        placeholder="搜索商品名称/款号/条码"
        clearable
        class="search-input"
        @keyup.enter="loadProducts"
      >
        <template #prefix>
          <el-icon><Search /></el-icon>
        </template>
      </el-input>
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        start-placeholder="入库时间起"
        end-placeholder="入库时间止"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        class="date-picker"
      />
      <div class="export-count-filter">
        <el-input-number
          v-model="exportCountMin"
          :min="0"
          placeholder="导出次数≥"
          controls-position="right"
          class="count-input"
        />
        <span class="separator">-</span>
        <el-input-number
          v-model="exportCountMax"
          :min="0"
          placeholder="导出次数≤"
          controls-position="right"
          class="count-input"
        />
      </div>
      <el-button type="primary" @click="loadProducts">
        <el-icon><Search /></el-icon>搜索
      </el-button>
      <el-button @click="resetSearch">
        <el-icon><Refresh /></el-icon>重置
      </el-button>
    </div>

    <!-- 商品表格 -->
    <div class="table-container">
      <el-table
        ref="tableRef"
        :data="products"
        v-loading="loading"
        stripe
        border
        highlight-current-row
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
        class="product-table"
      >
        <el-table-column type="selection" width="50" fixed />
        <el-table-column prop="style_no" label="款号" width="100" fixed show-overflow-tooltip />
        <el-table-column prop="name" label="商品名称" width="150" fixed show-overflow-tooltip />
        <el-table-column prop="barcode" label="条码" width="140" show-overflow-tooltip />
        <el-table-column prop="created_at" label="入库时间" width="160" />
        <el-table-column prop="purchase_price" label="进货价" width="90">
          <template #default="{ row }">
            <span class="price">¥{{ row.purchase_price }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="sale_price" label="销售价" width="90">
          <template #default="{ row }">
            <span class="price sale">¥{{ row.sale_price }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="stock_quantity" label="库存" width="70">
          <template #default="{ row }">
            <el-tag :type="row.stock_quantity > 0 ? 'success' : 'danger'" size="small">
              {{ row.stock_quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="export_count" label="导出次数" width="80" />
        <el-table-column prop="category" label="类别" width="80" show-overflow-tooltip />
        <el-table-column prop="color" label="颜色" width="70" />
        <el-table-column prop="size" label="尺码" width="70" />
        <el-table-column prop="fabric1" label="面料1" width="80" show-overflow-tooltip />
        <el-table-column prop="fabric1_ratio" label="比例" width="60" />
        <el-table-column prop="fabric2" label="面料2" width="80" show-overflow-tooltip />
        <el-table-column prop="fabric2_ratio" label="比例" width="60" />
        <el-table-column prop="fabric3" label="面料3" width="80" show-overflow-tooltip />
        <el-table-column prop="fabric3_ratio" label="比例" width="60" />
        <el-table-column prop="fabric4" label="面料4" width="80" show-overflow-tooltip />
        <el-table-column prop="fabric4_ratio" label="比例" width="60" />
        <el-table-column prop="fabric5" label="面料5" width="80" show-overflow-tooltip />
        <el-table-column prop="fabric5_ratio" label="比例" width="60" />
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click.stop="editProduct(row)">编辑</el-button>
            <el-button size="small" type="danger" link @click.stop="deleteProduct(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页 -->
    <div class="pagination-container">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100, 200]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadProducts"
        @current-change="loadProducts"
      />
    </div>

    <!-- 新增/编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="900px"
      destroy-on-close
      class="product-dialog"
    >
      <el-form :model="form" label-width="100px" :rules="rules" ref="formRef">
        <!-- 款号放第一位 -->
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="* 款号" prop="style_no">
              <el-input v-model="form.style_no" placeholder="自动生成，可修改" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="商品名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入商品名称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="条码">
              <el-input v-model="form.barcode" placeholder="留空自动生成" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="初始库存" v-if="!isEdit">
              <el-input-number v-model="form.stock_quantity" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="类别">
              <el-input v-model="form.category" placeholder="请输入类别" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="颜色">
              <el-input v-model="form.color" placeholder="请输入颜色" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="尺码">
              <el-input v-model="form.size" placeholder="请输入尺码" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="供应商">
              <el-input v-model="form.supplier" placeholder="请输入供应商" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="进货价">
              <el-input-number v-model="form.purchase_price" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="销售价">
              <el-input-number v-model="form.sale_price" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-divider content-position="left">面料信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="面料1">
              <el-input v-model="form.fabric1" placeholder="请输入面料1" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="面料1比例">
              <el-input v-model="form.fabric1_ratio" placeholder="如：60%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="面料2">
              <el-input v-model="form.fabric2" placeholder="请输入面料2" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="面料2比例">
              <el-input v-model="form.fabric2_ratio" placeholder="如：40%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="面料3">
              <el-input v-model="form.fabric3" placeholder="请输入面料3" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="面料3比例">
              <el-input v-model="form.fabric3_ratio" placeholder="如：30%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="面料4">
              <el-input v-model="form.fabric4" placeholder="请输入面料4" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="面料4比例">
              <el-input v-model="form.fabric4_ratio" placeholder="如：20%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="面料5">
              <el-input v-model="form.fabric5" placeholder="请输入面料5" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="面料5比例">
              <el-input v-model="form.fabric5_ratio" placeholder="如：10%" />
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-divider content-position="left">其他信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="等级">
              <el-input v-model="form.grade" placeholder="请输入等级" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="产地">
              <el-input v-model="form.origin" placeholder="请输入产地" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm" :loading="submitting">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getProductList, createProduct, updateProduct, deleteProduct as deleteProductApi, exportSelectedProducts, generateStyleNo } from '@/api/product'

const tableRef = ref(null)
const products = ref([])
const loading = ref(false)
const searchKeyword = ref('')
const dateRange = ref([])
const exportCountMin = ref(null)
const exportCountMax = ref(null)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const selectedProducts = ref([])

const dialogVisible = ref(false)
const isEdit = ref(false)
const isCopy = ref(false)
const editId = ref(null)
const formRef = ref(null)
const submitting = ref(false)

const dialogTitle = computed(() => {
  if (isCopy.value) return '复制商品'
  if (isEdit.value) return '编辑商品'
  return '新增商品'
})

const defaultForm = {
  name: '',
  barcode: '',
  style_no: '',
  category: '',
  color: '',
  size: '',
  purchase_price: 0,
  sale_price: 0,
  supplier: '',
  stock_quantity: 1, // 初始库存默认1
  fabric1: '',
  fabric1_ratio: '',
  fabric2: '',
  fabric2_ratio: '',
  fabric3: '',
  fabric3_ratio: '',
  fabric4: '',
  fabric4_ratio: '',
  fabric5: '',
  fabric5_ratio: '',
  grade: '合格品',
  origin: '中国',
}

const form = ref({ ...defaultForm })

const rules = {
  name: [{ required: true, message: '请输入商品名称', trigger: 'blur' }],
  style_no: [{ required: true, message: '请输入款号', trigger: 'blur' }],
}

const loadProducts = async () => {
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      size: pageSize.value,
      keyword: searchKeyword.value,
    }
    if (dateRange.value && dateRange.value.length === 2) {
      params.date_from = dateRange.value[0]
      params.date_to = dateRange.value[1]
    }
    if (exportCountMin.value !== null) {
      params.export_count_min = exportCountMin.value
    }
    if (exportCountMax.value !== null) {
      params.export_count_max = exportCountMax.value
    }
    const res = await getProductList(params)
    products.value = res.data.items
    total.value = res.data.total
  } catch (error) {
    ElMessage.error('加载商品列表失败')
  } finally {
    loading.value = false
  }
}

const resetSearch = () => {
  searchKeyword.value = ''
  dateRange.value = []
  exportCountMin.value = null
  exportCountMax.value = null
  currentPage.value = 1
  loadProducts()
}

const handleSelectionChange = (selection) => {
  selectedProducts.value = selection
}

const handleRowClick = (row) => {
  tableRef.value.toggleRowSelection(row)
}

const showAddDialog = async () => {
  isEdit.value = false
  isCopy.value = false
  editId.value = null
  form.value = { ...defaultForm }
  
  // 自动生成款号
  try {
    const res = await generateStyleNo()
    form.value.style_no = res.data.style_no
  } catch (error) {
    console.error('生成款号失败:', error)
  }
  
  dialogVisible.value = true
}

const editProduct = (row) => {
  isEdit.value = true
  isCopy.value = false
  editId.value = row.id
  form.value = { ...row }
  dialogVisible.value = true
}

const handleCopy = async () => {
  if (selectedProducts.value.length !== 1) return
  const source = selectedProducts.value[0]
  isEdit.value = false
  isCopy.value = true
  editId.value = null
  form.value = {
    ...source,
    barcode: '', // 条码留空，自动生成
    name: source.name + ' (副本)',
    stock_quantity: 1, // 初始库存默认1
  }
  
  // 自动生成新款号
  try {
    const res = await generateStyleNo()
    form.value.style_no = res.data.style_no
  } catch (error) {
    console.error('生成款号失败:', error)
  }
  
  dialogVisible.value = true
}

const submitForm = async () => {
  try {
    await formRef.value.validate()
    submitting.value = true

    if (isEdit.value) {
      await updateProduct(editId.value, form.value)
      ElMessage.success('更新成功')
    } else {
      await createProduct(form.value)
      ElMessage.success(isCopy.value ? '复制成功' : '创建成功')
    }

    dialogVisible.value = false
    loadProducts()
  } catch (error) {
    if (error.message) {
      ElMessage.error(error.message)
    }
  } finally {
    submitting.value = false
  }
}

const deleteProduct = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除这个商品吗？', '提示', {
      type: 'warning',
    })
    await deleteProductApi(row.id)
    ElMessage.success('删除成功')
    loadProducts()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleExportSelected = async () => {
  if (selectedProducts.value.length === 0) {
    ElMessage.warning('请先选择要导出的商品')
    return
  }
  try {
    const productIds = selectedProducts.value.map(p => p.id)
    const res = await exportSelectedProducts(productIds)
    const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '商品数据.xlsx'
    link.click()
    window.URL.revokeObjectURL(url)
    ElMessage.success('导出成功')
    // 刷新列表，更新导出次数
    loadProducts()
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

onMounted(() => {
  loadProducts()
})
</script>

<style scoped>
.product-list {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: calc(100vh - 100px);
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 16px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(102, 126, 234, 0.3);
}

.page-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 20px;
  font-weight: 600;
  color: #fff;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.search-bar {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  padding: 16px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  flex-wrap: wrap;
  align-items: center;
}

.search-input {
  width: 220px;
}

.date-picker {
  width: 260px;
}

.export-count-filter {
  display: flex;
  align-items: center;
  gap: 8px;
}

.count-input {
  width: 110px;
}

.separator {
  color: #909399;
}

.table-container {
  background-color: #fff;
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.product-table {
  width: 100%;
}

.product-table :deep(.el-table__row) {
  cursor: pointer;
}

.product-table :deep(.el-table__row:hover) {
  background-color: #ecf5ff !important;
}

.price {
  font-weight: 500;
  color: #606266;
}

.price.sale {
  color: #67c23a;
}

.pagination-container {
  display: flex;
  justify-content: center;
  margin-top: 20px;
  padding: 16px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.product-dialog :deep(.el-dialog__header) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 16px 20px;
  margin: 0;
  border-radius: 8px 8px 0 0;
}

.product-dialog :deep(.el-dialog__title) {
  color: #fff;
  font-weight: 600;
}

.product-dialog :deep(.el-dialog__headerbtn .el-dialog__close) {
  color: #fff;
}

.product-dialog :deep(.el-divider__text) {
  color: #667eea;
  font-weight: 500;
}
</style>
