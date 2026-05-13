<template>
  <div class="app-layout">
    <!-- 侧边栏 -->
    <aside class="sidebar" :class="{ collapsed: isCollapse }">
      <div class="sidebar-header">
        <div class="logo-mark">
          <el-icon :size="18"><ShoppingBag /></el-icon>
        </div>
        <div class="logo-text" v-show="!isCollapse">
          <span class="brand-name">INVENTORY</span>
          <span class="brand-sub">服装管理系统</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: isActive(item.path) }"
        >
          <el-icon class="nav-icon"><component :is="item.icon" /></el-icon>
          <span class="nav-label" v-show="!isCollapse">{{ item.label }}</span>
          <span class="nav-indicator" v-if="isActive(item.path)"></span>
        </router-link>
      </nav>

      <div class="sidebar-footer" v-show="!isCollapse">
        <div class="version-badge">v{{ appVersion }}</div>
      </div>
    </aside>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 顶部栏 -->
      <header class="top-bar">
        <div class="top-bar-left">
          <button class="collapse-btn" @click="toggleCollapse">
            <el-icon :size="14">
              <Fold v-if="!isCollapse" />
              <Expand v-else />
            </el-icon>
          </button>
          <div class="breadcrumb">
            <span class="breadcrumb-home">首页</span>
            <span class="breadcrumb-sep">/</span>
            <span class="breadcrumb-current">{{ currentRouteName }}</span>
          </div>
        </div>
        <div class="top-bar-right">
          <div class="user-badge">
            <span class="user-avatar">管</span>
            <span class="user-name">管理员</span>
          </div>
        </div>
      </header>

      <!-- 页面内容 -->
      <div class="page-content">
        <router-view v-slot="{ Component }">
          <transition name="page-fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  DataAnalysis,
  Goods,
  Box,
  List,
  TrendCharts,
  PieChart,
  Setting,
  ShoppingBag,
  Fold,
  Expand
} from '@element-plus/icons-vue'

const route = useRoute()
const isCollapse = ref(false)
const appVersion = ref('1.3.11')

const menuItems = [
  { path: '/dashboard', label: '数据看板', icon: 'DataAnalysis' },
  { path: '/products', label: '商品管理', icon: 'Goods' },
  { path: '/inventory', label: '库存管理', icon: 'Box' },
  { path: '/orders', label: '订单管理', icon: 'List' },
  { path: '/reports/sales', label: '销售报表', icon: 'TrendCharts' },
  { path: '/reports/financial', label: '财务报表', icon: 'PieChart' },
  { path: '/settings', label: '系统设置', icon: 'Setting' },
]

const routeNames = {
  '/dashboard': '数据看板',
  '/products': '商品管理',
  '/inventory': '库存管理',
  '/orders': '订单管理',
  '/reports/sales': '销售报表',
  '/reports/financial': '财务报表',
  '/settings': '系统设置',
}

const currentRouteName = computed(() => routeNames[route.path] || '首页')

const isActive = (path) => {
  return route.path === path
}

const toggleCollapse = () => {
  isCollapse.value = !isCollapse.value
}
</script>

<style>
/* ========== CSS 变量 ========== */
:root {
  /* 色彩系统 */
  --color-bg: #FAFAF8;
  --color-bg-warm: #F4F2EA;
  --color-bg-card: #FFFFFF;
  --color-bg-sidebar: #1A1A1A;
  --color-bg-hover: #F4F2EA;

  --color-text-primary: #1A1A1A;
  --color-text-secondary: #6B6B6B;
  --color-text-muted: #9B9B9B;
  --color-text-inverse: #FAFAF8;

  --color-accent: #C8A45C;
  --color-accent-light: rgba(200, 164, 92, 0.15);
  --color-accent-dark: #A88A4A;

  --color-border: #E8E6E1;
  --color-border-light: #F0EEEA;

  --color-success: #4DC611;
  --color-warning: #C8A45C;
  --color-danger: #FF3636;
  --color-info: #5A7B9A;

  /* 字体系统 - 使用系统字体栈 */
  --font-display: -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --font-body: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", "Cascadia Code", Consolas, monospace;

  /* 间距系统 */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 24px;
  --space-xl: 32px;
  --space-2xl: 48px;

  /* 圆角 */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 16px;

  /* 阴影 */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-md: 0 4px 12px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.08);

  /* 过渡 */
  --transition-fast: 0.15s ease;
  --transition-base: 0.25s ease;
  --transition-slow: 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

/* ========== 全局重置 ========== */
*, *::before, *::after {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  font-size: 14px;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

body {
  font-family: var(--font-body);
  color: var(--color-text-primary);
  background-color: var(--color-bg);
  line-height: 1.6;
}

#app {
  height: 100vh;
  overflow: hidden;
}

/* ========== 布局结构 ========== */
.app-layout {
  display: flex;
  height: 100vh;
  background-color: var(--color-bg);
}

/* ========== 侧边栏 ========== */
.sidebar {
  width: 240px;
  background-color: var(--color-bg-sidebar);
  display: flex;
  flex-direction: column;
  transition: width var(--transition-slow);
  position: relative;
  overflow: hidden;
}

.sidebar.collapsed {
  width: 72px;
}

.sidebar-header {
  padding: var(--space-xl);
  display: flex;
  align-items: center;
  gap: var(--space-md);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo-mark {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-accent);
  border-radius: var(--radius-md);
  flex-shrink: 0;
  color: var(--color-bg-sidebar);
}

.logo-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-name {
  font-family: var(--font-display);
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-inverse);
  letter-spacing: 2px;
}

.brand-sub {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-top: 2px;
}

/* ========== 导航菜单 ========== */
.sidebar-nav {
  flex: 1;
  padding: var(--space-lg) var(--space-md);
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-md);
  padding: var(--space-md);
  color: var(--color-text-muted);
  text-decoration: none;
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
  position: relative;
}

.nav-item:hover {
  color: var(--color-text-inverse);
  background-color: rgba(255, 255, 255, 0.06);
}

.nav-item.active {
  color: var(--color-accent);
  background-color: rgba(200, 164, 92, 0.1);
}

.nav-icon {
  font-size: 18px;
  width: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.nav-label {
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
}

.nav-indicator {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 20px;
  background-color: var(--color-accent);
  border-radius: 0 2px 2px 0;
}

.sidebar-footer {
  padding: var(--space-lg);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.version-badge {
  font-size: 11px;
  color: var(--color-text-muted);
  font-family: var(--font-mono);
}

/* ========== 主内容区 ========== */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: var(--color-bg);
}

/* ========== 顶部栏 ========== */
.top-bar {
  height: 64px;
  padding: 0 var(--space-xl);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background-color: var(--color-bg-card);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.top-bar-left {
  display: flex;
  align-items: center;
  gap: var(--space-lg);
}

.collapse-btn {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--transition-base);
  color: var(--color-text-secondary);
}

.collapse-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-accent);
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: 13px;
}

.breadcrumb-home {
  color: var(--color-text-muted);
}

.breadcrumb-sep {
  color: var(--color-border);
}

.breadcrumb-current {
  color: var(--color-text-primary);
  font-weight: 500;
}

.top-bar-right {
  display: flex;
  align-items: center;
  gap: var(--space-md);
}

.user-badge {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  padding: var(--space-sm) var(--space-md);
  background-color: var(--color-bg-warm);
  border-radius: var(--radius-lg);
}

.user-avatar {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: var(--color-accent);
  color: var(--color-bg-sidebar);
  font-size: 12px;
  font-weight: 600;
  border-radius: 50%;
}

.user-name {
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-primary);
}

/* ========== 页面内容 ========== */
.page-content {
  flex: 1;
  padding: var(--space-xl);
  overflow-y: auto;
  background-color: var(--color-bg);
}

/* ========== 页面过渡动画 ========== */
.page-fade-enter-active {
  animation: pageEnter 0.3s ease-out;
}

.page-fade-leave-active {
  animation: pageLeave 0.2s ease-in;
}

@keyframes pageEnter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pageLeave {
  from {
    opacity: 1;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(-8px);
  }
}

/* ========== 全局组件样式 ========== */

/* 页面容器 */
.page-container {
  animation: fadeIn 0.4s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 页面头部 */
.page-header {
  margin-bottom: var(--space-xl);
  padding-bottom: var(--space-lg);
  border-bottom: 1px solid var(--color-border);
}

.page-title {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
  color: var(--color-text-primary);
  letter-spacing: -0.5px;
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

/* 卡片样式 */
.content-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  padding: var(--space-xl);
  transition: all var(--transition-base);
}

.content-card:hover {
  box-shadow: var(--shadow-md);
}

/* 统计卡片 */
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: var(--space-lg);
  margin-bottom: var(--space-xl);
}

.stat-card {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  padding: var(--space-xl);
  border: 1px solid var(--color-border);
  transition: all var(--transition-base);
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}

.stat-label {
  font-size: 12px;
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: var(--space-sm);
}

.stat-value {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 600;
  color: var(--color-text-primary);
  line-height: 1.2;
}

.stat-change {
  font-size: 12px;
  margin-top: var(--space-sm);
  display: flex;
  align-items: center;
  gap: var(--space-xs);
}

.stat-change.positive {
  color: var(--color-success);
}

.stat-change.negative {
  color: var(--color-danger);
}

/* 搜索栏 */
.search-bar {
  display: flex;
  gap: var(--space-md);
  margin-bottom: var(--space-xl);
  flex-wrap: wrap;
  align-items: center;
}

/* 表格容器 */
.table-wrapper {
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  overflow: hidden;
}

/* 分页容器 */
.pagination-wrapper {
  display: flex;
  justify-content: center;
  padding: var(--space-xl);
  background-color: var(--color-bg-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border);
  margin-top: var(--space-lg);
}

/* ========== Element Plus 覆盖样式 ========== */

/* 表格 */
.el-table {
  --el-table-border-color: var(--color-border);
  --el-table-header-bg-color: var(--color-bg-warm);
  --el-table-row-hover-bg-color: var(--color-bg-hover);
  --el-table-bg-color: var(--color-bg-card);
  --el-table-tr-bg-color: var(--color-bg-card);
  font-family: var(--font-body);
}

.el-table th.el-table__cell {
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--color-text-secondary);
}

.el-table td.el-table__cell {
  font-size: 13px;
}

/* 按钮 */
.el-button {
  font-family: var(--font-body);
  font-weight: 500;
  border-radius: var(--radius-md);
  transition: all var(--transition-base);
}

.el-button--primary {
  --el-button-bg-color: var(--color-accent);
  --el-button-border-color: var(--color-accent);
  --el-button-hover-bg-color: var(--color-accent-dark);
  --el-button-hover-border-color: var(--color-accent-dark);
}

.el-button--default {
  --el-button-bg-color: var(--color-bg-card);
  --el-button-border-color: var(--color-border);
}

.el-button--default:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

/* 输入框 */
.el-input__wrapper {
  border-radius: var(--radius-md);
  box-shadow: 0 0 0 1px var(--color-border) inset;
  transition: all var(--transition-base);
}

.el-input__wrapper:hover {
  box-shadow: 0 0 0 1px var(--color-accent-light) inset;
}

.el-input__wrapper.is-focus {
  box-shadow: 0 0 0 1px var(--color-accent) inset;
}

/* 对话框 */
.el-dialog {
  border-radius: var(--radius-lg);
  overflow: hidden;
  margin: 0 auto;
}

.el-dialog__header {
  padding: 22px 28px 18px;
  margin: 0;
  display: flex;
  align-items: center;
  background: linear-gradient(135deg, var(--color-bg-warm) 0%, var(--color-bg-card) 100%);
  border-bottom: 1px solid var(--color-border);
}

.el-dialog__title {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text-primary);
  letter-spacing: -0.3px;
  line-height: 1.3;
  position: relative;
  padding-left: 14px;
}

.el-dialog__title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 2px;
  bottom: 2px;
  width: 3px;
  border-radius: 2px;
  background: var(--color-accent);
}

.el-dialog__headerbtn {
  top: 18px;
  right: 20px;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.el-dialog__headerbtn:hover {
  background-color: rgba(0, 0, 0, 0.05);
}

.el-dialog__headerbtn .el-dialog__close {
  color: var(--color-text-muted);
  font-size: 16px;
  transition: color var(--transition-fast);
}

.el-dialog__headerbtn:hover .el-dialog__close {
  color: var(--color-text-primary);
}

.el-dialog__body {
  padding: 24px 28px;
  color: var(--color-text-primary);
}

.el-dialog__footer {
  padding: 18px 28px 10px;
  border-top: 1px solid var(--color-border-light);
}

.el-overlay .el-dialog {
  margin-top: 10vh;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.04);
}

.el-overlay {
  background-color: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(2px);
}

/* 标签 */
.el-tag {
  border-radius: var(--radius-sm);
  font-weight: 500;
}

/* 分页 */
.el-pagination {
  --el-pagination-button-bg-color: var(--color-bg-card);
  --el-pagination-hover-color: var(--color-accent);
}

/* 选择器 */
.el-select__wrapper {
  border-radius: var(--radius-md);
}

/* 日期选择器 */
.el-date-editor {
  border-radius: var(--radius-md);
}

/* 日期选择器 - 金色主题 */
.el-picker-panel {
  border-color: var(--color-border);
}

/* 快捷按钮侧边栏 */
.el-picker-panel__sidebar {
  padding: 8px;
  background: linear-gradient(180deg, #FAFAF8 0%, #f8f6f0 100%);
  border-right: 1px solid var(--color-border);
}

.el-picker-panel__shortcut {
  display: block;
  width: 100%;
  padding: 8px 14px;
  margin-bottom: 2px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: #6b5c3e;
  background: transparent;
  text-align: center;
  transition: all 0.2s ease;
  line-height: 1.4;
  cursor: pointer;
}

.el-picker-panel__shortcut:last-child {
  margin-bottom: 0;
}

.el-picker-panel__shortcut:hover {
  background: var(--color-accent-light);
  color: var(--color-accent);
  transform: translateX(2px);
}

.el-picker-panel__shortcut:active {
  background: rgba(200, 164, 92, 0.25);
  transform: translateX(1px);
}

/* 消息提示 */
.el-message {
  border-radius: var(--radius-lg);
  font-family: var(--font-body);
}

/* 分割线 */
.el-divider__text {
  font-family: var(--font-body);
  font-weight: 500;
  color: var(--color-text-secondary);
}

/* 表单标签 */
.el-form-item__label {
  font-weight: 500;
  color: var(--color-text-secondary);
}

/* ========== 滚动条样式 ========== */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background-color: var(--color-border);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background-color: var(--color-text-muted);
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    z-index: 100;
    height: 100vh;
  }
  
  .sidebar.collapsed {
    transform: translateX(-100%);
  }
  
  .main-content {
    margin-left: 0;
  }
  
  .stat-grid {
    grid-template-columns: 1fr;
  }
}
</style>
