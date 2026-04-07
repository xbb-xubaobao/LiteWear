# Frontend Views - 页面组件

## 概述
Vue 3 组合式 API 页面组件，对应各功能模块。

## 页面列表

| 页面文件 | 功能 | 路由路径 |
|----------|------|----------|
| ProductList.vue | 商品列表（搜索、分页、操作） | `/products` |
| ProductImport.vue | Excel 批量导入商品 | `/products/import` |
| InventoryCheck.vue | 库存查询与盘点 | `/inventory` |
| OrderList.vue | 销售订单列表 | `/orders` |
| OrderDetail.vue | 订单详情（含价格调整记录） | `/orders/:id` |
| Dashboard.vue | 数据看板（统计图表） | `/dashboard` |
| SalesReport.vue | 销售明细报表 | `/reports/sales` |
| FinancialReport.vue | 财务报表 | `/reports/financial` |
| SystemConfig.vue | 系统配置管理 | `/config` |

## 约定

- 使用 Vue 3 `<script setup>` 组合式 API
- UI 组件使用 Element Plus
- API 调用通过 `src/api/` 封装
- 表格分页使用 Element Plus `el-pagination`
- 表单校验使用 `el-form` rules
