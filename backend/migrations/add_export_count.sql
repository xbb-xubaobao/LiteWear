-- 更新已存在的数据库：添加导出次数字段
USE clothing_inventory_db;
GO

-- 检查字段是否存在，不存在则添加
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('products') AND name = 'export_count')
BEGIN
    ALTER TABLE products ADD export_count INT DEFAULT 0;
    PRINT N'已添加 export_count 字段';
END
ELSE
BEGIN
    PRINT N'export_count 字段已存在';
END
GO
