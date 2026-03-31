<template>
  <div class="product-import">
    <div class="page-header">
      <h2 class="page-title">商品导入</h2>
      <el-button @click="$router.push('/products')">
        <el-icon><ArrowLeft /></el-icon>返回商品列表
      </el-button>
    </div>

    <el-card shadow="never">
      <template #header>
        <div class="card-header">
          <span>上传 Excel 文件</span>
          <el-button type="primary" link @click="downloadTemplate">下载模板</el-button>
        </div>
      </template>

      <el-upload
        ref="uploadRef"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".xlsx,.xls"
        :on-change="handleFileChange"
        :on-exceed="handleExceed"
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">
          将 Excel 文件拖到此处，或<em>点击上传</em>
        </div>
        <template #tip>
          <div class="el-upload__tip">
            只能上传 .xlsx/.xls 文件，且文件大小不超过 10MB
          </div>
        </template>
      </el-upload>

      <div class="import-actions">
        <el-button type="primary" @click="handleImport" :loading="importing" :disabled="!selectedFile">
          开始导入
        </el-button>
        <el-button @click="resetUpload">重置</el-button>
      </div>
    </el-card>

    <!-- 导入结果 -->
    <el-card v-if="importResult" shadow="never" style="margin-top: 20px;">
      <template #header>
        <span>导入结果</span>
      </template>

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
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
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
  // 创建模板 Excel - 包含面料信息和初始库存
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
.product-import {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.import-actions {
  margin-top: 20px;
  text-align: center;
}

.el-upload__tip {
  color: #909399;
  font-size: 12px;
}
</style>
