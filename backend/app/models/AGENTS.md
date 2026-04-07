# Backend Models - 数据模型层

## 概述
SQLAlchemy ORM 数据模型定义，对应数据库表结构。

## 模型列表

| 模型文件 | 对应表 | 说明 |
|----------|--------|------|
| product.py | products | 商品信息（条码、款号、面料等） |
| inventory.py | inventory | 库存记录（在库/已售数量） |
| order.py | orders | 销售订单（订单号、金额、支付状态） |
| order_detail.py | order_details | 订单明细（商品、数量、单价） |
| price_adjustment.py | order_price_adjustments | 价格调整记录 |
| system_config.py | system_configs | 系统配置项 |

## 约定

- 所有模型继承自 `db.Model`
- 使用 `is_active` 字段实现软删除
- 时间字段使用 `datetime` 类型
- 金额字段使用 `Numeric(10, 2)` 对应 DECIMAL(10,2)
- 条码字段 `barcode` 设置唯一索引
- 扩展字段 `exp1` ~ `exp6` 为 VARCHAR(255)

## 关系

- Product ↔ Inventory: 1:1
- Order ↔ OrderDetail: 1:N
- Order ↔ PriceAdjustment: 1:N
