# Backend Services - 业务逻辑层

## 概述
核心业务逻辑实现，被路由层调用。

## 服务模块

| 服务文件 | 功能 |
|----------|------|
| product_service.py | 商品增删改查、条码生成、Excel 导入导出 |
| inventory_service.py | 库存管理、入库/出库、盘点 |
| sales_service.py | 订单创建、价格调整、库存扣减 |
| report_service.py | 统计报表生成 |
| config_service.py | 系统配置管理 |
| excel_service.py | Excel 文件处理通用逻辑 |
| barcode_service.py | 条码编号生成（SP + 日期 + 序号） |

## 约定

- 服务函数接收已校验的参数
- 数据库操作通过 SQLAlchemy session
- 事务管理使用 `db.session.commit()` / `db.session.rollback()`
- Excel 处理使用 openpyxl
- 条码生成规则: `SP` + `YYYYMMDD` + 3位序号
