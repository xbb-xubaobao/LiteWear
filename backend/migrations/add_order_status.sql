-- 服装入库销售管理系统 - 订单状态和支付状态扩展
-- 数据库: clothing_inventory_db
-- 新增字段: order_status
-- 修改字段: payment_status (更新现有数据)

USE clothing_inventory_db;
GO

-- =====================================================
-- 1. 添加 order_status 字段
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.columns WHERE object_id = OBJECT_ID('orders') AND name = 'order_status')
BEGIN
    ALTER TABLE orders ADD order_status NVARCHAR(20) NOT NULL DEFAULT N'confirmed';
    PRINT N'已添加 order_status 字段';
END
ELSE
BEGIN
    PRINT N'order_status 字段已存在';
END
GO

-- =====================================================
-- 2. 更新现有订单的 payment_status
-- 将中文状态值更新为英文状态值
-- =====================================================
-- 更新"已确认"为"paid"
UPDATE orders SET payment_status = N'paid' WHERE payment_status = N'已确认';
PRINT N'已更新 payment_status: 已确认 -> paid';

-- 更新"completed"为"paid"
UPDATE orders SET payment_status = N'paid' WHERE payment_status = N'completed';
PRINT N'已更新 payment_status: completed -> paid';

-- 更新"pending"为"unpaid"
UPDATE orders SET payment_status = N'unpaid' WHERE payment_status = N'pending';
PRINT N'已更新 payment_status: pending -> unpaid';
GO

-- =====================================================
-- 3. 更新现有订单的 order_status
-- 默认所有现有订单为"confirmed"状态
-- =====================================================
UPDATE orders SET order_status = N'confirmed' WHERE order_status IS NULL OR order_status = '';
PRINT N'已更新 order_status 默认值';
GO

-- =====================================================
-- 4. 添加字段注释
-- =====================================================
-- 添加 order_status 字段注释
IF NOT EXISTS (
    SELECT * FROM sys.extended_properties 
    WHERE major_id = OBJECT_ID('orders') 
    AND minor_id = (SELECT column_id FROM sys.columns WHERE object_id = OBJECT_ID('orders') AND name = 'order_status')
    AND name = 'MS_Description'
)
BEGIN
    EXEC sp_addextendedproperty 
        @name = N'MS_Description', 
        @value = N'订单状态：confirmed-确认, shipped-发货, completed-完成, cancelled-取消', 
        @level0type = N'SCHEMA', @level0name = N'dbo', 
        @level1type = N'TABLE', @level1name = N'orders', 
        @level2type = N'COLUMN', @level2name = N'order_status';
    PRINT N'已添加 order_status 字段注释';
END
GO

-- =====================================================
-- 5. 创建索引（可选，提高查询性能）
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_orders_order_status' AND object_id = OBJECT_ID('orders'))
BEGIN
    CREATE INDEX IX_orders_order_status ON orders(order_status);
    PRINT N'已创建 order_status 索引';
END
GO

-- =====================================================
-- 6. 验证更新结果
-- =====================================================
PRINT N'';
PRINT N'=== 更新验证 ===';
PRINT N'';

-- 统计各支付状态的数量
PRINT N'支付状态统计:';
SELECT payment_status, COUNT(*) as count FROM orders GROUP BY payment_status;
PRINT N'';

-- 统计各订单状态的数量
PRINT N'订单状态统计:';
SELECT order_status, COUNT(*) as count FROM orders GROUP BY order_status;
GO

PRINT N'';
PRINT N'订单状态和支付状态扩展完成！';
PRINT N'';
PRINT N'=== 状态值说明 ===';
PRINT N'支付状态 (payment_status):';
PRINT N'  - unpaid: 未支付';
PRINT N'  - paid: 已支付';
PRINT N'  - partial: 部分支付';
PRINT N'  - refunded: 退款';
PRINT N'  - cancelled: 已取消';
PRINT N'';
PRINT N'订单状态 (order_status):';
PRINT N'  - confirmed: 确认';
PRINT N'  - shipped: 发货';
PRINT N'  - completed: 完成';
PRINT N'  - cancelled: 取消';
GO
