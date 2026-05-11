import request from './request'

// 生成款号
export function generateStyleNo() {
  return request({
    url: '/products/generate-style-no',
    method: 'get',
  })
}

// 获取商品列表
export function getProductList(params) {
  return request({
    url: '/products',
    method: 'get',
    params,
  })
}

// 获取商品详情（通过条码）
export function getProductByBarcode(barcode) {
  return request({
    url: `/products/${barcode}`,
    method: 'get',
  })
}

// 获取商品详情（通过ID）
export function getProductById(id) {
  return request({
    url: `/products/id/${id}`,
    method: 'get',
  })
}

// 创建商品
export function createProduct(data) {
  return request({
    url: '/products',
    method: 'post',
    data,
  })
}

// 更新商品
export function updateProduct(id, data) {
  return request({
    url: `/products/${id}`,
    method: 'put',
    data,
  })
}

// 删除商品
export function deleteProduct(id) {
  return request({
    url: `/products/${id}`,
    method: 'delete',
  })
}

// 导入商品
export function importProducts(file) {
  const formData = new FormData()
  formData.append('file', file)
  return request({
    url: '/products/import',
    method: 'post',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}

// 导出商品（标签打印用）
export function exportProducts(type = 'label') {
  return request({
    url: `/products/export?type=${type}`,
    method: 'get',
    responseType: 'blob',
  })
}

// 导出选中的商品
export function exportSelectedProducts(productIds) {
  return request({
    url: '/products/export-selected',
    method: 'post',
    data: { product_ids: productIds },
    responseType: 'blob',
  })
}

// 获取商品管理页汇总统计
export function getProductDashboardStats() {
  return request({
    url: '/products/dashboard-stats',
    method: 'get',
  })
}
