# Frontend API - 接口封装

## 概述
Axios 请求封装，按模块组织 API 调用。

## 模块列表

| 文件 | 功能 |
|------|------|
| request.js | Axios 实例配置、拦截器、统一错误处理 |
| product.js | 商品相关 API（CRUD、导入导出） |
| inventory.js | 库存相关 API |
| order.js | 订单相关 API |
| report.js | 报表相关 API |
| config.js | 系统配置 API |

## 约定

- 基础请求通过 `request.js` 封装的 axios 实例
- 响应拦截器统一处理 `{ code, message, data }` 格式
- 错误拦截器统一处理网络异常和 HTTP 错误
- Vite 代理将 `/api` 转发到 `http://localhost:16601`
