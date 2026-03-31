import request from './request'

// 获取配置
export function getConfig(key) {
  return request({
    url: '/configs',
    method: 'get',
    params: key ? { key } : {},
  })
}

// 更新配置
export function updateConfig(data) {
  return request({
    url: '/configs',
    method: 'put',
    data,
  })
}

// 批量更新配置
export function batchUpdateConfig(data) {
  return request({
    url: '/configs/batch',
    method: 'put',
    data,
  })
}
