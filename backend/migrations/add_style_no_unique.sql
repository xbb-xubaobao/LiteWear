-- 添加款号唯一索引
USE clothing_inventory_db;
GO

-- 检查索引是否存在，不存在则创建
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_products_style_no_unique' AND object_id = OBJECT_ID('products'))
BEGIN
    -- 先清理空的style_no记录（如果需要强制唯一）
    -- UPDATE products SET style_no = NULL WHERE style_no = '' OR style_no IS NULL;
    
    -- 创建唯一索引
    CREATE UNIQUE INDEX IX_products_style_no_unique ON products(style_no) WHERE style_no IS NOT NULL;
    PRINT N'已添加款号唯一索引';
END
ELSE
BEGIN
    PRINT N'款号唯一索引已存在';
END
GO
