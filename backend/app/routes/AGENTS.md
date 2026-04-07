# Backend Routes - API 路由层

## 概述
RESTful API 路由定义，按模块组织，统一 `/api/v1` 前缀。

## 路由模块

| 路由文件 | URL 前缀 | 功能 |
|----------|----------|------|
| products.py | `/api/v1/products` | 商品 CRUD、Excel 导入导出 |
| inventory.py | `/api/v1/inventory` | 库存查询、更新、盘点 |
| sales.py | `/api/v1/sales` | 扫码识别、订单创建、价格调整 |
| reports.py | `/api/v1/reports` | 销售/库存/财务报表 |
| configs.py | `/api/v1/configs` | 系统配置读写 |

## 统一响应格式

```json
{
  "code": 200,
  "message": "success",
  "data": {}
}
```

## 约定

- 路由函数只做参数校验和响应封装
- 业务逻辑委托给 `app/services/` 层
- 错误处理返回统一错误响应格式
- 分页参数: `page`, `size`
- 文件上传使用 `request.files`

## API 端点清单

详见根目录 `部署指南.md` 第五节
