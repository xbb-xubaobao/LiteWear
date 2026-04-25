-- 服装入库销售管理系统 - 订单表新增字段
-- 数据库: clothing_inventory_db
-- 新增字段: 客户名、快递单号、联系方式、备注

USE clothing_inventory_db;
GO

-- 检查 customer_name 字段是否存在，不存在则添加
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('orders') AND name = 'customer_name')
BEGIN
    ALTER TABLE orders ADD customer_name NVARCHAR(100);
    PRINT N'已添加 customer_name 字段';
END
ELSE
BEGIN
    PRINT N'customer_name 字段已存在';
END
GO

-- 检查 express_no 字段是否存在，不存在则添加
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('orders') AND name = 'express_no')
BEGIN
    ALTER TABLE orders ADD express_no NVARCHAR(100);
    PRINT N'已添加 express_no 字段';
END
ELSE
BEGIN
    PRINT N'express_no 字段已存在';
END
GO

-- 检查 contact_phone 字段是否存在，不存在则添加
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('orders') AND name = 'contact_phone')
BEGIN
    ALTER TABLE orders ADD contact_phone NVARCHAR(50);
    PRINT N'已添加 contact_phone 字段';
END
ELSE
BEGIN
    PRINT N'contact_phone 字段已存在';
END
GO

-- 检查 remarks 字段是否存在，不存在则添加
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('orders') AND name = 'remarks')
BEGIN
    ALTER TABLE orders ADD remarks NVARCHAR(1000);
    PRINT N'已添加 remarks 字段';
END
ELSE
BEGIN
    PRINT N'remarks 字段已存在';
END
GO

PRINT N'订单表字段扩展完成！';
GO
