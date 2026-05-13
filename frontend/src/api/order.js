import request from './request'

// 扫码识别商品
export function scanProduct(barcode) {
  return request({
    url: '/sales/scan',
    method: 'get',
    params: { barcode },
  })
}

// 创建销售订单
export function createOrder(data) {
  return request({
    url: '/sales/orders',
    method: 'post',
    data,
  })
}

// 获取订单列表
export function getOrderList(params) {
  return request({
    url: '/sales/orders',
    method: 'get',
    params,
  })
}

// 获取订单统计
export function getOrderStatistics(params) {
  return request({
    url: '/sales/orders/statistics',
    method: 'get',
    params,
  })
}

// 获取订单详情
export function getOrderDetail(orderId) {
  return request({
    url: `/sales/orders/${orderId}`,
    method: 'get',
  })
}

// 价格调整
export function adjustOrderPrice(orderId, data) {
  return request({
    url: `/sales/orders/${orderId}/adjust-price`,
    method: 'post',
    data,
  })
}

// 同步离线订单
export function syncOfflineOrders(data) {
  return request({
    url: '/sales/sync/orders',
    method: 'post',
    data,
  })
}
