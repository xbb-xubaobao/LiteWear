<template>
  <div class="import-page">
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon"><el-icon><Goods /></el-icon></span>
        商品导入
      </h1>
      <el-button @click="$router.push('/products')">
        <el-icon><ArrowLeft /></el-icon> 返回商品列表
      </el-button>
    </div>

    <div class="content-card">
      <div class="card-header">
        <span class="card-title">上传 Excel 文件</span>
        <el-button type="primary" plain @click="downloadTemplate"><el-icon><Download /></el-icon> 下载模板</el-button>
      </div>

      <el-upload
        ref="uploadRef"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".xlsx,.xls"
        :on-change="handleFileChange"
        :on-exceed="handleExceed"
        class="upload-area"
      >
        <div class="upload-content">
          <div class="upload-icon"><el-icon size="32"><Upload /></el-icon></div>
          <div class="upload-text">
            将 Excel 文件拖到此处，或<em>点击上传</em>
          </div>
          <div class="upload-tip">
            只能上传 .xlsx/.xls 文件，且文件大小不超过 10MB
          </div>
        </div>
      </el-upload>

      <div class="import-actions">
        <el-button type="primary" @click="handleImport" :loading="importing" :disabled="!selectedFile">
          <el-icon><Upload /></el-icon> 开始导入
        </el-button>
        <el-button @click="resetUpload"><el-icon><RefreshRight /></el-icon> 重置</el-button>
      </div>
    </div>

    <div class="content-card result-card" v-if="importResult">
      <div class="card-title">导入结果</div>

      <el-result
        :icon="importResult.failed_count === 0 ? 'success' : 'warning'"
        :title="`导入完成`"
        :sub-title="`成功: ${importResult.success_count} 条，失败: ${importResult.failed_count} 条`"
      />

      <el-collapse v-if="importResult.errors?.length > 0">
        <el-collapse-item title="查看错误详情">
          <el-table :data="importResult.errors" stripe border size="small">
            <el-table-column prop="row" label="行号" width="80" />
            <el-table-column prop="error" label="错误信息" />
            <el-table-column label="数据" min-width="200">
              <template #default="{ row }">
                <el-popover placement="left" :width="300" trigger="click">
                  <template #reference>
                    <el-button size="small">查看数据</el-button>
                  </template>
                  <pre>{{ JSON.stringify(row.data, null, 2) }}</pre>
                </el-popover>
              </template>
            </el-table-column>
          </el-table>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Goods, ArrowLeft, Upload, Download, RefreshRight } from '@element-plus/icons-vue'
import { importProducts } from '@/api/product'

const uploadRef = ref(null)
const selectedFile = ref(null)
const importing = ref(false)
const importResult = ref(null)

const handleFileChange = (file) => {
  selectedFile.value = file.raw
}

const handleExceed = () => {
  ElMessage.warning('只能上传一个文件')
}

const resetUpload = () => {
  uploadRef.value?.clearFiles()
  selectedFile.value = null
  importResult.value = null
}

const handleImport = async () => {
  if (!selectedFile.value) {
    ElMessage.warning('请先选择文件')
    return
  }

  importing.value = true
  try {
    const res = await importProducts(selectedFile.value)
    importResult.value = res.data
    ElMessage.success(res.message)
  } catch (error) {
    ElMessage.error('导入失败: ' + (error.message || '未知错误'))
  } finally {
    importing.value = false
  }
}

const downloadTemplate = () => {
  const headers = [
    '商品名称', '款号', '类别', '尺码', '颜色', '进货价', '销售价', '供应商',
    '面料1', '面料1比例', '面料2', '面料2比例', '面料3', '面料3比例',
    '面料4', '面料4比例', '面料5', '面料5比例',
    '等级', '产地', '初始库存'
  ]
  const csvContent = headers.join(',') + '\n'
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8' })
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = '商品导入模板.csv'
  link.click()
  window.URL.revokeObjectURL(url)
  ElMessage.success('模板下载成功')
}
</script>

<style scoped>
.import-page {
  animation: fadeIn 0.4s ease-out;
}

.import-page :deep(.el-button .el-icon) {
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

.content-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--space-md);
  margin-bottom: var(--space-md);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--space-md);
}

.card-title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.upload-area {
  width: 100%;
}

.upload-area :deep(.el-upload-dragger) {
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-md);
  transition: all var(--transition-base);
}

.upload-area :deep(.el-upload-dragger:hover) {
  border-color: var(--color-accent);
  background-color: var(--color-bg-hover);
}

.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-md);
}

.upload-icon {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-accent-light);
  border-radius: var(--radius-lg);
  color: var(--color-accent);
  font-size: 24px;
}

.upload-text {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.upload-text em {
  color: var(--color-accent);
  font-style: normal;
}

.upload-tip {
  font-size: 12px;
  color: var(--color-text-muted);
}

.import-actions {
  margin-top: var(--space-md);
  text-align: center;
}

.result-card {
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
