import request from './request'

// 获取看板统计
export function getDashboardSummary() {
  return request({
    url: '/reports/dashboard/summary',
    method: 'get',
  })
}

// 获取销售报表
export function getSalesReport(params) {
  return request({
    url: '/reports/sales',
    method: 'get',
    params,
  })
}

// 获取库存报表
export function getInventoryReport() {
  return request({
    url: '/reports/inventory',
    method: 'get',
  })
}

// 获取财务报表
export function getFinancialReport(params) {
  return request({
    url: '/reports/financial',
    method: 'get',
    params,
  })
}
