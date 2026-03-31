<template>
  <div class="system-config">
    <div class="page-header">
      <h2 class="page-title">系统设置</h2>
    </div>

    <el-card shadow="never" v-loading="loading">
      <el-form :model="configs" label-width="150px">
        <el-form-item label="系统名称">
          <el-input v-model="configs.system_name" placeholder="请输入系统名称" />
        </el-form-item>
        <el-form-item label="条码前缀">
          <el-input v-model="configs.barcode_prefix" placeholder="如: SP" />
        </el-form-item>
        <el-form-item label="订单号前缀">
          <el-input v-model="configs.order_prefix" placeholder="如: XS" />
        </el-form-item>
        <el-form-item label="货币符号">
          <el-input v-model="configs.currency" placeholder="如: ¥" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="saveConfig" :loading="saving">保存设置</el-button>
          <el-button @click="loadConfig">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" style="margin-top: 20px;">
      <template #header>
        <span>系统信息</span>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="系统版本">1.0.0</el-descriptions-item>
        <el-descriptions-item label="数据库">SQL Server 2019</el-descriptions-item>
        <el-descriptions-item label="后端框架">Flask (Python)</el-descriptions-item>
        <el-descriptions-item label="前端框架">Vue 3 + Element Plus</el-descriptions-item>
      </el-descriptions>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getConfig, batchUpdateConfig } from '@/api/config'

const configs = ref({
  system_name: '',
  barcode_prefix: '',
  order_prefix: '',
  currency: '',
})

const loading = ref(false)
const saving = ref(false)

const loadConfig = async () => {
  loading.value = true
  try {
    const res = await getConfig()
    const configList = res.data
    configList.forEach(item => {
      if (configs.value.hasOwnProperty(item.config_key)) {
        configs.value[item.config_key] = item.config_value
      }
    })
  } catch (error) {
    ElMessage.error('加载配置失败')
  } finally {
    loading.value = false
  }
}

const saveConfig = async () => {
  saving.value = true
  try {
    const configList = Object.entries(configs.value).map(([key, value]) => ({
      config_key: key,
      config_value: value,
    }))
    await batchUpdateConfig({ configs: configList })
    ElMessage.success('保存成功')
  } catch (error) {
    ElMessage.error('保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.system-config {
  padding: 20px;
}
</style>
