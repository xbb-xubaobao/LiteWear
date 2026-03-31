import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue'),
    meta: { title: '数据看板' },
  },
  {
    path: '/products',
    name: 'Products',
    component: () => import('@/views/ProductList.vue'),
    meta: { title: '商品管理' },
  },
  {
    path: '/products/import',
    name: 'ProductImport',
    component: () => import('@/views/ProductImport.vue'),
    meta: { title: '商品导入' },
  },
  {
    path: '/inventory',
    name: 'Inventory',
    component: () => import('@/views/InventoryCheck.vue'),
    meta: { title: '库存管理' },
  },
  {
    path: '/orders',
    name: 'Orders',
    component: () => import('@/views/OrderList.vue'),
    meta: { title: '订单管理' },
  },
  {
    path: '/orders/:id',
    name: 'OrderDetail',
    component: () => import('@/views/OrderDetail.vue'),
    meta: { title: '订单详情' },
  },
  {
    path: '/reports/sales',
    name: 'SalesReport',
    component: () => import('@/views/SalesReport.vue'),
    meta: { title: '销售报表' },
  },
  {
    path: '/reports/financial',
    name: 'FinancialReport',
    component: () => import('@/views/FinancialReport.vue'),
    meta: { title: '财务报表' },
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/views/SystemConfig.vue'),
    meta: { title: '系统设置' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫
router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 服装管理系统` : '服装管理系统'
  next()
})

export default router
