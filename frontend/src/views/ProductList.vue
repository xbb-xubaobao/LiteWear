<template>
  <div class="products-page">
    <!-- 页面头部 -->
    <div class="page-header">
      <div class="page-header-content">
        <h1 class="page-title">
          <span class="page-title-icon"><el-icon><Goods /></el-icon></span>
          商品管理
        </h1>
        <div class="page-actions">
          <el-button type="success" @click="$router.push('/products/import')">
            <el-icon><Upload /></el-icon> 导入商品
          </el-button>
          <el-button type="primary" class="export-excel-btn" @click="handleExportSelected" :disabled="selectedProducts.length === 0">
            <el-icon><Download /></el-icon> 导出Excel ({{ selectedProducts.length }})
          </el-button>
          <el-button type="primary" @click="showAddDialog">
            <el-icon><Plus /></el-icon> 新增商品
          </el-button>
        </div>
      </div>
    </div>

    <!-- 汇总统计 -->
    <div class="dashboard-stats">
      <div class="stats-group">
        <div class="stats-group-title">商品概览</div>
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.total_style_count }}</div>
            <div class="stat-label">商品款数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value">{{ dashboardStats.total_piece_count }}</div>
            <div class="stat-label">商品件数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value sale">{{ dashboardStats.in_stock_style_count }}</div>
            <div class="stat-label">在库款数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value sale">{{ dashboardStats.in_stock_piece_count }}</div>
            <div class="stat-label">在库件数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value loss">{{ dashboardStats.sold_style_count }}</div>
            <div class="stat-label">销售款数</div>
          </div>
          <div class="stat-card">
            <div class="stat-value loss">{{ dashboardStats.sold_piece_count }}</div>
            <div class="stat-label">销售件数</div>
          </div>
        </div>
      </div>
      <div class="stats-group">
        <div class="stats-group-title">金额分析</div>
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value">¥{{ dashboardStats.total_purchase_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总进货金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value sale">¥{{ dashboardStats.total_sale_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总销售金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value loss" :class="dashboardStats.total_profit_amount >= 0 ? 'profit' : 'loss'">¥{{ dashboardStats.total_profit_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">总利润金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" :class="dashboardStats.total_profit_rate >= 0 ? 'profit' : 'loss'">{{ dashboardStats.total_profit_rate }}%</div>
            <div class="stat-label">总利润率</div>
          </div>
        </div>
      </div>
      <div class="stats-group">
        <div class="stats-group-title">成交分析</div>
        <div class="stats-cards">
          <div class="stat-card">
            <div class="stat-value">¥{{ dashboardStats.actual_sold_purchase_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">已售进货金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value sale">¥{{ dashboardStats.actual_sold_amount?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">已售金额</div>
          </div>
          <div class="stat-card">
            <div class="stat-value loss" :class="dashboardStats.actual_sold_profit >= 0 ? 'profit' : 'loss'">¥{{ dashboardStats.actual_sold_profit?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) }}</div>
            <div class="stat-label">已售利润</div>
          </div>
          <div class="stat-card">
            <div class="stat-value" :class="dashboardStats.actual_sold_profit_rate >= 0 ? 'profit' : 'loss'">{{ dashboardStats.actual_sold_profit_rate }}%</div>
            <div class="stat-label">已售利润率</div>
          </div>
        </div>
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
      />
      <el-date-picker
        v-model="dateRange"
        type="daterange"
        start-placeholder="入库时间起"
        end-placeholder="入库时间止"
        format="YYYY-MM-DD"
        value-format="YYYY-MM-DD"
        :shortcuts="dateShortcuts"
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
        <span class="separator">—</span>
        <el-input-number
          v-model="exportCountMax"
          :min="0"
          placeholder="≤导出次数"
          controls-position="right"
          class="count-input"
        />
      </div>
      <el-button type="primary" @click="loadProducts"><el-icon><Search /></el-icon> 搜索</el-button>
      <el-button @click="resetSearch"><el-icon><Refresh /></el-icon> 重置</el-button>
    </div>

    <!-- 商品表格 -->
    <div class="table-wrapper">
      <el-table
        ref="tableRef"
        :data="products"
        v-loading="loading"
        stripe
        border
        highlight-current-row
        @selection-change="handleSelectionChange"
        @row-click="handleRowClick"
      >
        <el-table-column type="selection" width="50" fixed />
        <el-table-column prop="style_no" label="款号" width="100" fixed show-overflow-tooltip />
        <el-table-column prop="name" label="商品名称" width="200" fixed show-overflow-tooltip />
        <el-table-column prop="created_at" label="入库时间" width="150" />
        <el-table-column prop="color" label="颜色" width="70" />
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
        <el-table-column label="利润" width="80">
          <template #default="{ row }">
            <span class="price loss">¥{{ (row.sale_price - row.purchase_price) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="利润率" width="80">
          <template #default="{ row }">
            <span :class="getProfitRateClass(row)">
              {{ row.purchase_price > 0 ? ((row.sale_price - row.purchase_price) / row.purchase_price * 100).toFixed(1) : 0 }}%
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="stock_quantity" label="库存" width="70">
          <template #default="{ row }">
            <el-tag :type="row.stock_quantity > 0 ? 'success' : 'danger'">
              {{ row.stock_quantity }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="sold_quantity" label="已售" width="70">
          <template #default="{ row }">
            <el-tag :type="row.sold_quantity > 0 ? 'warning' : 'info'">
              {{ row.sold_quantity || 0 }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="export_count" label="导出次数" width="80" />
        <el-table-column prop="barcode" label="条码" width="120" show-overflow-tooltip />
        <el-table-column prop="category" label="类别" width="100" show-overflow-tooltip />
        <el-table-column prop="size" label="尺码" width="70" />
        <el-table-column prop="fabric1" label="面料1" width="100" show-overflow-tooltip />
        <el-table-column prop="fabric1_ratio" label="比例" width="60" />
        <el-table-column prop="fabric2" label="面料2" width="100" show-overflow-tooltip />
        <el-table-column prop="fabric2_ratio" label="比例" width="60" />
        <el-table-column prop="fabric3" label="面料3" width="100" show-overflow-tooltip />
        <el-table-column prop="fabric3_ratio" label="比例" width="60" />
        <el-table-column prop="fabric4" label="面料4" width="100" show-overflow-tooltip />
        <el-table-column prop="fabric4_ratio" label="比例" width="60" />
        <el-table-column prop="fabric5" label="面料5" width="100" show-overflow-tooltip />
        <el-table-column prop="fabric5_ratio" label="比例" width="60" />
        <el-table-column prop="updated_at" label="更新时间" width="150" />
        <el-table-column label="操作" width="195" fixed="right">
          <template #default="{ row }">
            <div class="action-btns">
              <span class="action-btn action-edit" @click.stop="editProduct(row)">
                <el-icon><Edit /></el-icon> 编辑
              </span>
              <span class="action-btn action-copy" @click.stop="handleCopy(row)">
                <el-icon><CopyDocument /></el-icon> 复制
              </span>
              <span v-if="!row.sold_quantity" class="action-btn action-delete" @click.stop="deleteProduct(row)">
                <el-icon><Delete /></el-icon> 删除
              </span>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页 -->
    <div class="pagination-wrapper">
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
    >
      <el-form :model="form" label-width="90px" :rules="rules" ref="formRef">
        <!-- 款号放第一位 -->
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="* 款号" prop="style_no">
              <el-input v-model="form.style_no" placeholder="自动生成，可修改" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="条码">
              <el-input v-model="form.barcode" placeholder="自动生成" disabled />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="24">
            <el-form-item label="商品名称" prop="name">
              <el-input v-model="form.name" placeholder="请输入商品名称" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="类别">
          <el-input v-model="form.category" placeholder="请输入类别" />
          <div class="quick-tags">
            <div v-for="group in categoryGroups" :key="group.label" class="quick-tag-group">
              <span class="quick-tag-group-label">{{ group.label }}</span>
              <div class="quick-tag-list">
                <span
                  v-for="item in group.items"
                  :key="item"
                  :class="['quick-tag', form.category === item && 'quick-tag-active']"
                  @click="form.category = item"
                >{{ item }}</span>
              </div>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="颜色">
          <el-input v-model="form.color" placeholder="请输入颜色" />
          <div class="quick-tags flat">
            <span
              v-for="item in colorOptions"
              :key="item"
              :class="['quick-tag', form.color === item && 'quick-tag-active']"
              @click="form.color = item"
            >{{ item }}</span>
          </div>
        </el-form-item>
        <el-form-item label="尺码">
          <el-input v-model="form.size" placeholder="请输入尺码" />
          <div class="quick-tags flat">
            <span
              v-for="item in sizeOptions"
              :key="item"
              :class="['quick-tag', form.size === item && 'quick-tag-active']"
              @click="form.size = item"
            >{{ item }}</span>
          </div>
        </el-form-item>
        <el-form-item label="供应商">
          <el-input v-model="form.supplier" placeholder="请输入供应商" />
          <div class="quick-tags flat">
            <span
              v-for="item in supplierOptions"
              :key="item"
              :class="['quick-tag', form.supplier === item && 'quick-tag-active']"
              @click="form.supplier = item"
            >{{ item }}</span>
          </div>
        </el-form-item>

        <el-divider content-position="left" style="margin-top: 50px;">价格与库存</el-divider>

        <el-row :gutter="10">
          <el-col :span="8">
            <el-form-item label="进货价">
              <el-input-number v-model="form.purchase_price" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="销售价">
              <el-input-number v-model="form.sale_price" :min="0" :precision="2" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="初始库存" v-if="!isEdit">
              <el-input-number v-model="form.stock_quantity" :min="0" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <div class="profit-preview" v-if="form.sale_price > 0 || form.purchase_price > 0">
          <div class="profit-preview-item">
            <span class="profit-preview-label">利润</span>
            <span :class="formProfit >= 0 ? 'profit-preview-value profit' : 'profit-preview-value loss'">
              ¥{{ formProfit.toFixed(2) }}
            </span>
          </div>
          <div class="profit-preview-item">
            <span class="profit-preview-label">利润率</span>
            <span :class="formProfit >= 0 ? 'profit-preview-value profit' : 'profit-preview-value loss'">
              {{ formProfitRate }}%
            </span>
          </div>
          <div class="profit-preview-item">
            <span class="profit-preview-label">毛利率</span>
            <span :class="formProfit >= 0 ? 'profit-preview-value profit' : 'profit-preview-value loss'">
              {{ formGrossProfitRate }}%
            </span>
          </div>
        </div>

        <el-divider content-position="left">面料信息</el-divider>
        <el-row :gutter="20">
          <el-col :span="15">
            <el-form-item label="面料1">
              <el-input v-model="form.fabric1" placeholder="请输入面料1" />
            </el-form-item>
          </el-col>
          <el-col :span="9">
            <el-form-item label="比例">
              <el-input v-model="form.fabric1_ratio" placeholder="如：60%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="15">
            <el-form-item label="面料2">
              <el-input v-model="form.fabric2" placeholder="请输入面料2" />
            </el-form-item>
          </el-col>
          <el-col :span="9">
            <el-form-item label="比例">
              <el-input v-model="form.fabric2_ratio" placeholder="如：40%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="15">
            <el-form-item label="面料3">
              <el-input v-model="form.fabric3" placeholder="请输入面料3" />
            </el-form-item>
          </el-col>
          <el-col :span="9">
            <el-form-item label="比例">
              <el-input v-model="form.fabric3_ratio" placeholder="如：30%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="15">
            <el-form-item label="面料4">
              <el-input v-model="form.fabric4" placeholder="请输入面料4" />
            </el-form-item>
          </el-col>
          <el-col :span="9">
            <el-form-item label="比例">
              <el-input v-model="form.fabric4_ratio" placeholder="如：20%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="15">
            <el-form-item label="面料5">
              <el-input v-model="form.fabric5" placeholder="请输入面料5" />
            </el-form-item>
          </el-col>
          <el-col :span="9">
            <el-form-item label="比例">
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
import { Goods, Edit, CopyDocument, Delete, Upload, Download, Plus, Search, Refresh } from '@element-plus/icons-vue'
import { getProductList, createProduct, updateProduct, deleteProduct as deleteProductApi, exportSelectedProducts, generateStyleNo, getProductDashboardStats } from '@/api/product'
import { dateShortcuts } from '@/utils/dateShortcuts'

const categoryGroups = [
  { label: '上装', items: ['T恤', '长袖', '衬衫/罩衫', '针织', '毛衣', '卫衣/帽衫', '打底衫', '吊带'] },
  { label: '裤装', items: ['牛仔裤', '休闲裤', '阔腿裤', '打底裤', '短裤', '西裤'] },
  { label: '外套', items: ['羽绒服', '棉服', '皮衣', '夹克', '牛仔外套', '西装', '风衣', '大衣', '防晒衣'] },
  { label: '裙装', items: ['连衣裙', '半身裙', '短裙', '长裙', 'A字裙'] },
  { label: '其他', items: ['套装', '两件套', '包包', '帆布包', '围巾', '袜子', '首饰'] },
]

const colorOptions = ['黑', '白', '灰', '红', '黄', '蓝', '藏青', '棕', '杏色', '米色', '绿色', '粉色', '紫色', '卡其', '酒红', '深蓝', '深灰', '浅灰']

const sizeOptions = ['均码', 'XS', 'S', 'M', 'L', 'XL', 'XXL']

const supplierOptions = ['批发店铺', '批发微信', '淘宝', '一手APP', '阿里巴巴', '合伙人']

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
const dashboardStats = ref({
  total_style_count: 0,
  total_piece_count: 0,
  in_stock_style_count: 0,
  in_stock_piece_count: 0,
  sold_style_count: 0,
  sold_piece_count: 0,
  total_purchase_amount: 0,
  total_sale_amount: 0,
  total_profit_amount: 0,
  total_profit_rate: 0,
  actual_sold_amount: 0,
  actual_sold_purchase_amount: 0,
  actual_sold_profit: 0,
  actual_sold_profit_rate: 0,
})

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

const formProfit = computed(() => {
  return (form.value.sale_price || 0) - (form.value.purchase_price || 0)
})

const formProfitRate = computed(() => {
  const purchase = form.value.purchase_price || 0
  if (purchase <= 0) return 0
  return ((form.value.sale_price - purchase) / purchase * 100).toFixed(1)
})

const formGrossProfitRate = computed(() => {
  const sale = form.value.sale_price || 0
  if (sale <= 0) return 0
  return ((sale - (form.value.purchase_price || 0)) / sale * 100).toFixed(1)
})

const defaultForm = {
  name: '',
  barcode: '',
  style_no: '',
  category: '',
  color: '',
  size: '均码',
  purchase_price: 0,
  sale_price: 0,
  supplier: '批发微信',
  stock_quantity: 1,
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

const loadDashboardStats = async () => {
  try {
    const res = await getProductDashboardStats()
    dashboardStats.value = res.data
  } catch (error) {
    console.error('加载汇总统计失败:', error)
  }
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

const handleCopy = async (row) => {
  const source = row
  isEdit.value = false
  isCopy.value = true
  editId.value = null
  form.value = {
    ...source,
    barcode: '',
    name: source.name,
    stock_quantity: 1,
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

const validateFabrics = () => {
  const fabrics = [
    { name: form.value.fabric1, ratio: form.value.fabric1_ratio, label: '面料1' },
    { name: form.value.fabric2, ratio: form.value.fabric2_ratio, label: '面料2' },
    { name: form.value.fabric3, ratio: form.value.fabric3_ratio, label: '面料3' },
    { name: form.value.fabric4, ratio: form.value.fabric4_ratio, label: '面料4' },
    { name: form.value.fabric5, ratio: form.value.fabric5_ratio, label: '面料5' },
  ]

  // 1. 面料和比例成组验证：有面料无比例 或 有比例无面料 都报错
  for (const f of fabrics) {
    if (f.name && !f.ratio) {
      ElMessage.error(`${f.label}已填写，请填写对应比例`)
      return false
    }
    if (f.ratio && !f.name) {
      ElMessage.error(`${f.label}比例已填写，请填写对应面料名称`)
      return false
    }
  }

  // 2. 比例求和必须为100（仅对有面料的组计算）
  const validRatios = fabrics.filter(f => f.name && f.ratio)
  if (validRatios.length > 0) {
    let sum = 0
    for (const f of validRatios) {
      const num = parseFloat(f.ratio.replace('%', ''))
      if (isNaN(num)) {
        ElMessage.error(`${f.label}比例格式不正确，请输入数字`)
        return false
      }
      sum += num
    }
    if (Math.abs(sum - 100) > 0.01) {
      ElMessage.error(`面料比例之和必须为100%，当前为${sum}%`)
      return false
    }

    // 3. 比例有值但没有%号时，自动补上%
    const ratioFields = ['fabric1_ratio', 'fabric2_ratio', 'fabric3_ratio', 'fabric4_ratio', 'fabric5_ratio']
    for (const field of ratioFields) {
      const val = form.value[field]
      if (val && !val.includes('%')) {
        form.value[field] = val + '%'
      }
    }
  }

  return true
}

const submitForm = async () => {
  try {
    await formRef.value.validate()

    if (!validateFabrics()) return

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
    loadDashboardStats()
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
    loadDashboardStats()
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
    loadProducts()
  } catch (error) {
    ElMessage.error('导出失败')
  }
}

const getProfitRateClass = (row) => {
  if (row.purchase_price <= 0) return 'profit-rate-low'
  const rate = (row.sale_price - row.purchase_price) / row.purchase_price * 100
  if (rate > 100) return 'profit-rate-high'
  if (rate >= 50) return 'profit-rate-mid'
  return 'profit-rate-low'
}

onMounted(() => {
  loadDashboardStats()
  loadProducts()
})
</script>

<style scoped>
.products-page {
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

.page-header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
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

.page-actions {
  display: flex;
  gap: var(--space-sm);
}

.page-actions .el-button .el-icon,
.search-bar .el-button .el-icon {
  margin: 0 6px 0 0;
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

.page-actions :deep(.export-excel-btn.el-button--primary:not(.is-disabled)) {
  background-color: #409eff;
  border-color: #409eff;
  color: #fff;
}

.page-actions :deep(.export-excel-btn.el-button--primary:not(.is-disabled):hover) {
  background-color: #337ecc;
  border-color: #337ecc;
  color: #fff;
}

.search-bar .el-button {
  margin: 0;
}

.sexport-count-active {
  color: #409eff;
  font-weight: 600;
}

.earch-bar {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
  flex-wrap: wrap;
  align-items: center;
  padding: var(--space-md);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
}

.search-input {
  width: 320px;
}

:deep(.date-picker) {
  width: 380px ;
  flex: 0 0 auto;
}

.export-count-filter {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.count-input {
  width: 120px;
}

.separator {
  color: var(--color-text-muted);
}

.table-wrapper {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

.table-wrapper :deep(.el-table__row) {
  cursor: pointer;
}

.table-wrapper :deep(.el-table__row:hover) {
  background-color: var(--color-bg-hover) !important;
}

.table-wrapper :deep(.el-table__row.current-row > td),
.table-wrapper :deep(.el-table__row.el-table__row--striped.current-row > td) {
  background-color: #F4F2EA !important;
}

.table-wrapper :deep(.el-table__row.selected > td) {
  background-color: #F4F2EA !important;
}

.table-wrapper :deep(.el-checkbox__input.is-checked + .el-checkbox__label) {
  color: var(--color-accent);
}

.table-wrapper :deep(.el-checkbox__input.is-checked .el-checkbox__inner),
.table-wrapper :deep(.el-checkbox__input.is-indeterminate .el-checkbox__inner) {
  background-color: var(--color-accent);
  border-color: var(--color-accent);
}

.price {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text-secondary);
}

.price.sale {
  color: var(--color-success);
}

.price.loss {
  color: var(--color-danger);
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

.action-copy {
  color: var(--color-success);
  background: rgba(16, 185, 129, 0.06);
}

.action-copy:hover {
  background: rgba(16, 185, 129, 0.15);
  color: var(--color-success);
}

.action-delete {
  color: var(--color-danger);
  background: rgba(239, 68, 68, 0.06);
}

.action-delete:hover {
  background: rgba(239, 68, 68, 0.15);
  color: var(--color-danger);
}

.profit-rate-low {
  font-size: 14px;
  font-weight: normal;
  color: #333;
}

.profit-rate-mid {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-success);
}

.profit-rate-high {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-danger);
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

:deep(.el-divider__text) {
  color: var(--color-accent);
  font-weight: 500;
}

:deep(.el-dialog) {
  margin-bottom: 60px;
}

.profit-preview {
  display: flex;
  gap: 28px;
  padding: 3px 32px;
  margin: -4px auto 24px;
  background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%);
  border-radius: 8px;
  border: 1px solid rgba(16, 185, 129, 0.15);
  justify-content: center;
  width: fit-content;
}

.profit-preview-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.profit-preview-label {
  font-size: 13px;
  color: #6b7280;
}

.profit-preview-value {
  font-size: 16px;
  font-weight: 700;
  font-family: var(--font-display);
}

.profit-preview-value.profit {
  color: #10b981;
}

.profit-preview-value.loss {
  color: #ef4444;
}

.quick-tags {
  margin-top: 6px;
}

.quick-tags.flat {
  display: flex;
  flex-wrap: wrap;
  margin-left: 2px;
  gap: 6px;
}

.quick-tag-group {
  margin-left: 6px;
  margin-bottom: 0px;
}

.quick-tag-group-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--color-text-muted);
  letter-spacing: 0.5px;
  margin-bottom: 0px;
  display: block;
}

.quick-tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-tag {
  display: inline-block;
  padding: 3px 10px;
  font-size: 12px;
  line-height: 18px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-bg-card);
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
  user-select: none;
}

.quick-tag:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.quick-tag-active {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: #fff;
  font-weight: 600;
}

.quick-tag-active:hover {
  opacity: 0.85;
  color: #fff;
}

.dashboard-stats {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-md);
  flex-wrap: wrap;
}

.stats-group {
  flex: 1;
  min-width: 280px;
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: 10px var(--space-md) 12px;
}

.stats-group-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-muted);
  margin-bottom: var(--space-sm);
  letter-spacing: 0.5px;
}

.stats-cards {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.stat-card {
  flex: 1;
  min-width: 60px;
  text-align: center;
  padding: 4px 0;
}

.stat-value {
  font-size: 17px;
  font-weight: 700;
  margin-top: 4px;
  color: var(--color-text-primary);
  font-family: var(--font-display);
  line-height: 1.3;
}

.stat-value.sale {
  color: var(--color-success);
}

.stat-value.profit {
  color: var(--color-success);
}

.stat-value.loss {
  color: var(--color-danger);
}

.stat-label {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 1px;
  margin-bottom: 1px;
}

.products-page :deep(.el-tag) {
  --el-tag-font-size: 14px;
}
</style>
