# 服装入库销售管理系统 - 项目知识库

**生成时间**: 2026-04-07
**项目类型**: 轻量级服装库存销售管理系统
**部署环境**: 局域网（Windows），预留云端迁移能力

## 概述

一套支持库存管理、条码化销售和数据看板的服装销售系统。后端 Flask + SQL Server，前端 Vue 3 + Element Plus。

## 项目结构

```
X_2603311/
├── backend/                    # Flask 后端
│   ├── app/
│   │   ├── models/            # SQLAlchemy 数据模型
│   │   ├── routes/            # RESTful API 路由
│   │   ├── services/          # 业务逻辑层
│   │   └── utils/             # 工具函数（条码生成、Excel处理）
│   ├── migrations/            # 数据库初始化脚本
│   ├── exports/               # 导出的Excel文件
│   ├── uploads/               # 上传的Excel文件
│   ├── config.py              # 配置（数据库连接、端口）
│   ├── requirements.txt       # Python依赖
│   └── run.py                 # 启动入口
│
├── frontend/                   # Vue 3 前端
│   ├── src/
│   │   ├── api/               # API 接口封装
│   │   ├── views/             # 页面组件
│   │   ├── components/        # 可复用组件
│   │   ├── router/            # 路由配置
│   │   ├── App.vue            # 根组件
│   │   └── main.js            # 入口文件
│   ├── vite.config.js         # Vite配置（含代理）
│   └── package.json           # Node依赖
│
├── 服装入库销售管理系统开发规划文档.md  # 开发规划
├── 部署指南.md                 # 部署说明
└── README.md                   # 项目简介
```

## 核心模块

| 模块 | 后端路由 | 前端页面 | 说明 |
|------|----------|----------|------|
| 商品管理 | `/api/v1/products` | 商品列表、新增、编辑 | CRUD + 条码生成 + Excel导入导出 |
| 库存管理 | `/api/v1/inventory` | 库存查询、盘点 | 实时库存、入库/出库 |
| 销售收银 | `/api/v1/sales/*` | 销售订单、订单列表 | 扫码识别、价格调整、订单生成 |
| 数据看板 | `/api/v1/reports/*` | 看板统计 | 销售/库存/财务统计 |
| 系统配置 | `/api/v1/configs` | 配置管理 | 系统参数配置 |

## 技术栈

| 层 | 技术 | 版本/说明 |
|----|------|-----------|
| 后端框架 | Flask | Python 3.9+ |
| 数据库 | SQL Server | 2019，端口22626 |
| ORM | SQLAlchemy | 对象关系映射 |
| Excel处理 | openpyxl | 导入导出 |
| 前端框架 | Vue 3 | 组合式API |
| UI组件 | Element Plus | 管理后台UI |
| 构建工具 | Vite | 快速开发服务器 |
| 图表 | ECharts | 数据可视化 |

## 数据库设计

### 核心表结构

| 表名 | 说明 | 关键字段 |
|------|------|----------|
| products | 商品信息 | barcode(唯一), name, style_no, category, size, color, sale_price |
| inventory | 库存记录 | product_id, stock_quantity, sold_quantity |
| orders | 销售订单 | order_no(唯一), total_amount, discount_amount, final_amount |
| order_details | 订单明细 | order_id, product_id, quantity, unit_price |
| order_price_adjustments | 价格调整 | order_id, original_price, adjusted_price |
| system_configs | 系统配置 | config_key, config_value |

### 数据库连接

- 服务器: `172.16.1.166:22626`
- 数据库: `clothing_inventory_db`
- 用户: `sa`
- 初始化脚本: `backend/migrations/init_schema.sql`

## 开发约定

### 后端

- 路由按模块组织在 `app/routes/` 下
- 业务逻辑放在 `app/services/`，路由层只做参数校验和响应封装
- 数据模型使用 SQLAlchemy，定义在 `app/models/`
- 统一响应格式: `{"code": 200, "message": "success", "data": {}}`
- API 版本前缀: `/api/v1`

### 前端

- Vue 3 组合式 API
- API 调用封装在 `src/api/` 下
- 页面组件在 `src/views/` 下
- Vite 代理配置将 `/api` 转发到后端 `http://localhost:16601`

### 条码编号规则

- 格式: `SP` + 日期 + 序号 (如: SP20260331001)
- 订单号格式: `XS` + 日期 + 序号 (如: XS20260331001)

## 启动命令

### 后端

```bash
cd backend
python run.py
# 或双击 start.bat
# 服务地址: http://localhost:16601
# 健康检查: http://localhost:16601/health
```

### 前端

```bash
cd frontend
npm install  # 首次运行
npm run dev
# 或双击 start.bat
# 访问地址: http://localhost:16701
```

## 开发里程碑

| 阶段 | 内容 | 预计周期 |
|------|------|----------|
| 第一阶段 | 基础框架搭建、数据库建表 | 2周 |
| 第二阶段 | 商品入库、条码导出、库存管理 | 3-4周 |
| 第三阶段 | APP扫码销售、价格调整、离线同步 | 2-3周 |
| 第四阶段 | 数据看板、报表导出 | 1-2周 |
| 第五阶段 | 测试优化、部署上线 | 1周 |

## 注意事项

- 数据库使用 SQL Server（非规划文档中的 MySQL）
- 开发环境前后端分离，通过 Vite 代理通信
- 生产环境需构建前端静态文件，由 Nginx 或 Flask 托管
- 条码打印通过导出 Excel，由标签打印机配套软件完成
- 所有金额字段使用 DECIMAL(10,2) 精度
- 软删除使用 `is_active` 标记，非物理删除
