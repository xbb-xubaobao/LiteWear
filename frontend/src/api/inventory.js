import request from './request'

// 获取库存
export function getInventory(productId) {
  return request({
    url: '/inventory',
    method: 'get',
    params: { product_id: productId },
  })
}

// 通过条码获取库存
export function getInventoryByBarcode(barcode) {
  return request({
    url: `/inventory/barcode/${barcode}`,
    method: 'get',
  })
}

// 更新库存（入库/出库）
export function updateInventory(data) {
  return request({
    url: '/inventory/update',
    method: 'post',
    data,
  })
}

// 调整库存（直接设置数量）
export function adjustInventory(data) {
  return request({
    url: '/inventory/adjust',
    method: 'post',
    data,
  })
}

// 库存盘点列表
export function getInventoryCheckList(keyword) {
  return request({
    url: '/inventory/check',
    method: 'get',
    params: { keyword },
  })
}
