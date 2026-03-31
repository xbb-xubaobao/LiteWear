-- =====================================================
-- 服装入库销售管理系统 - SQL Server 数据库初始化脚本
-- 数据库: SQL Server 2019
-- =====================================================

-- 创建数据库（如果不存在）
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'clothing_inventory_db')
BEGIN
    CREATE DATABASE clothing_inventory_db;
END
GO

USE clothing_inventory_db;
GO

-- =====================================================
-- 1. 商品信息表 (products)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'products') AND type in (N'U'))
BEGIN
    CREATE TABLE products (
        id INT IDENTITY(1,1) PRIMARY KEY,
        barcode NVARCHAR(50) NOT NULL,
        name NVARCHAR(200) NOT NULL,
        style_no NVARCHAR(100),
        category NVARCHAR(100),
        size NVARCHAR(50),
        color NVARCHAR(100),
        purchase_price DECIMAL(10, 2) DEFAULT 0,
        sale_price DECIMAL(10, 2) DEFAULT 0,
        supplier NVARCHAR(200),
        fabric1 NVARCHAR(100),
        fabric1_ratio NVARCHAR(20),
        fabric2 NVARCHAR(100),
        fabric2_ratio NVARCHAR(20),
        fabric3 NVARCHAR(100),
        fabric3_ratio NVARCHAR(20),
        fabric4 NVARCHAR(100),
        fabric4_ratio NVARCHAR(20),
        fabric5 NVARCHAR(100),
        fabric5_ratio NVARCHAR(20),
        grade NVARCHAR(50),
        origin NVARCHAR(100),
        exp1 NVARCHAR(255),
        exp2 NVARCHAR(255),
        exp3 NVARCHAR(255),
        exp4 NVARCHAR(255),
        exp5 NVARCHAR(255),
        exp6 NVARCHAR(255),
        export_count INT DEFAULT 0,
        created_at DATETIME2 DEFAULT GETDATE(),
        updated_at DATETIME2 DEFAULT GETDATE(),
        is_active TINYINT DEFAULT 1,
        CONSTRAINT UQ_products_barcode UNIQUE (barcode)
    );

    -- 创建索引
    CREATE INDEX IX_products_barcode ON products(barcode);
    CREATE INDEX IX_products_style_no ON products(style_no);
    CREATE INDEX IX_products_name ON products(name);
END
GO

-- =====================================================
-- 2. 库存表 (inventory)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'inventory') AND type in (N'U'))
BEGIN
    CREATE TABLE inventory (
        id INT IDENTITY(1,1) PRIMARY KEY,
        product_id INT NOT NULL,
        stock_quantity INT DEFAULT 0,
        sold_quantity INT DEFAULT 0,
        exp1 NVARCHAR(255),
        exp2 NVARCHAR(255),
        exp3 NVARCHAR(255),
        exp4 NVARCHAR(255),
        exp5 NVARCHAR(255),
        exp6 NVARCHAR(255),
        last_updated DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_inventory_product FOREIGN KEY (product_id) REFERENCES products(id)
    );

    -- 创建索引
    CREATE INDEX IX_inventory_product_id ON inventory(product_id);
END
GO

-- =====================================================
-- 3. 销售订单表 (orders)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'orders') AND type in (N'U'))
BEGIN
    CREATE TABLE orders (
        id INT IDENTITY(1,1) PRIMARY KEY,
        order_no NVARCHAR(50) NOT NULL,
        total_amount DECIMAL(10, 2) DEFAULT 0,
        discount_amount DECIMAL(10, 2) DEFAULT 0,
        final_amount DECIMAL(10, 2) DEFAULT 0,
        payment_status NVARCHAR(20) DEFAULT N'已确认',
        exp1 NVARCHAR(255),
        exp2 NVARCHAR(255),
        exp3 NVARCHAR(255),
        exp4 NVARCHAR(255),
        exp5 NVARCHAR(255),
        exp6 NVARCHAR(255),
        created_at DATETIME2 DEFAULT GETDATE(),
        created_by NVARCHAR(100),
        synced TINYINT DEFAULT 1,
        CONSTRAINT UQ_orders_order_no UNIQUE (order_no)
    );

    -- 创建索引
    CREATE INDEX IX_orders_order_no ON orders(order_no);
    CREATE INDEX IX_orders_created_at ON orders(created_at);
END
GO

-- =====================================================
-- 4. 订单明细表 (order_details)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'order_details') AND type in (N'U'))
BEGIN
    CREATE TABLE order_details (
        id INT IDENTITY(1,1) PRIMARY KEY,
        order_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT DEFAULT 1,
        unit_price DECIMAL(10, 2) DEFAULT 0,
        subtotal DECIMAL(10, 2) DEFAULT 0,
        barcode NVARCHAR(50),
        exp1 NVARCHAR(255),
        exp2 NVARCHAR(255),
        exp3 NVARCHAR(255),
        exp4 NVARCHAR(255),
        exp5 NVARCHAR(255),
        exp6 NVARCHAR(255),
        CONSTRAINT FK_order_details_order FOREIGN KEY (order_id) REFERENCES orders(id),
        CONSTRAINT FK_order_details_product FOREIGN KEY (product_id) REFERENCES products(id)
    );

    -- 创建索引
    CREATE INDEX IX_order_details_order_id ON order_details(order_id);
    CREATE INDEX IX_order_details_product_id ON order_details(product_id);
END
GO

-- =====================================================
-- 5. 价格调整记录表 (order_price_adjustments)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'order_price_adjustments') AND type in (N'U'))
BEGIN
    CREATE TABLE order_price_adjustments (
        id INT IDENTITY(1,1) PRIMARY KEY,
        order_id INT NOT NULL,
        order_detail_id INT,
        original_price DECIMAL(10, 2) DEFAULT 0,
        adjusted_price DECIMAL(10, 2) DEFAULT 0,
        adjustment_type NVARCHAR(50),
        reason NVARCHAR(500),
        exp1 NVARCHAR(255),
        exp2 NVARCHAR(255),
        exp3 NVARCHAR(255),
        exp4 NVARCHAR(255),
        exp5 NVARCHAR(255),
        exp6 NVARCHAR(255),
        created_at DATETIME2 DEFAULT GETDATE(),
        CONSTRAINT FK_price_adjustments_order FOREIGN KEY (order_id) REFERENCES orders(id),
        CONSTRAINT FK_price_adjustments_detail FOREIGN KEY (order_detail_id) REFERENCES order_details(id)
    );

    -- 创建索引
    CREATE INDEX IX_price_adjustments_order_id ON order_price_adjustments(order_id);
END
GO

-- =====================================================
-- 6. 系统配置表 (system_configs)
-- =====================================================
IF NOT EXISTS (SELECT * FROM sys.objects WHERE object_id = OBJECT_ID(N'system_configs') AND type in (N'U'))
BEGIN
    CREATE TABLE system_configs (
        id INT IDENTITY(1,1) PRIMARY KEY,
        config_key NVARCHAR(100) NOT NULL,
        config_value NVARCHAR(500),
        description NVARCHAR(500),
        exp1 NVARCHAR(255),
        exp2 NVARCHAR(255),
        exp3 NVARCHAR(255),
        exp4 NVARCHAR(255),
        exp5 NVARCHAR(255),
        exp6 NVARCHAR(255)
    );

    -- 创建唯一索引
    CREATE UNIQUE INDEX IX_system_configs_key ON system_configs(config_key);
END
GO

-- =====================================================
-- 插入默认系统配置
-- =====================================================
IF NOT EXISTS (SELECT 1 FROM system_configs WHERE config_key = 'system_name')
BEGIN
    INSERT INTO system_configs (config_key, config_value, description) VALUES
    ('system_name', N'服装入库销售管理系统', N'系统名称'),
    ('barcode_prefix', 'SP', N'条码前缀'),
    ('order_prefix', 'XS', N'订单号前缀'),
    ('currency', N'¥', N'货币符号'),
    ('version', '1.0.0', N'系统版本');
END
GO

PRINT N'数据库初始化完成！';
GO
