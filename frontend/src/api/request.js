import axios from 'axios'

// 创建 axios 实例
const request = axios.create({
  baseURL: '/api/v1',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 可以在这里添加 token 等
    return config
  },
  (error) => {
    console.error('请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    // 对于 blob 类型的响应，直接返回 response
    if (response.config.responseType === 'blob') {
      return response
    }
    
    const res = response.data
    if (res.code === 200) {
      return res
    } else {
      console.error('API 错误:', res.message)
      return Promise.reject(new Error(res.message || '请求失败'))
    }
  },
  (error) => {
    // 优先使用接口返回的 message 字段
    if (error.response && error.response.data) {
      const data = error.response.data
      // 如果是 JSON 格式的错误响应
      if (data.message) {
        return Promise.reject(new Error(data.message))
      }
      // 如果是 blob 类型但实际是错误响应
      if (error.response.config && error.response.config.responseType === 'blob') {
        return Promise.reject(new Error('导出失败，请稍后重试'))
      }
    }
    console.error('响应错误:', error)
    return Promise.reject(error)
  }
)

export default request
