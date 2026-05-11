<template>
  <div class="settings-page">
    <div class="page-header">
      <h1 class="page-title">
        <span class="page-title-icon"><el-icon><Setting /></el-icon></span>
        系统设置
      </h1>
    </div>

    <div class="content-card">
      <div class="section-title">基本配置</div>
      <el-form :model="configs" label-width="150px">
        <el-form-item label="系统名称">
          <el-input v-model="configs.system_name" placeholder="请输入系统名称" />
        </el-form-item>
        <el-form-item label="条码前缀">
          <el-input v-model="configs.barcode_prefix" placeholder="如: SP" />
        </el-form-item>
        <el-form-item label="款号前缀">
          <el-input v-model="configs.style_no_prefix" placeholder="如: HH" />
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
    </div>

    <div class="content-card">
      <div class="section-title">系统信息</div>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="系统版本">1.0.0</el-descriptions-item>
        <el-descriptions-item label="数据库">SQL Server 2019</el-descriptions-item>
        <el-descriptions-item label="后端框架">Flask (Python)</el-descriptions-item>
        <el-descriptions-item label="前端框架">Vue 3 + Element Plus</el-descriptions-item>
      </el-descriptions>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Setting } from '@element-plus/icons-vue'
import { getConfig, batchUpdateConfig } from '@/api/config'

const configs = ref({
  system_name: '',
  barcode_prefix: '',
  style_no_prefix: '',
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
.settings-page {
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

.content-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--space-md);
  margin-bottom: var(--space-md);
}

.section-title {
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--space-md);
  padding-bottom: var(--space-md);
  border-bottom: 1px solid var(--color-border);
}
</style>
