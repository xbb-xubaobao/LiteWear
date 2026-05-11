# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

服装入库销售管理系统 — 一个轻量级服装库存销售管理系统，包含后端 API、Web 管理后台和移动端 APP 三部分。当前版本 v1.3.11，处于第五阶段（测试优化、部署上线）。

## Commands

```bash
# 后端 (Flask, Python 3.9+, 端口 16601)
cd backend && python run.py          # 或 start.bat

# 前端 (Vue 3, 端口 16701)
cd frontend && npm install && npm run dev   # 首次需 npm install

# 移动端 (React Native Expo)
cd mobile-app && npm install && npx expo start   # 手机安装 Expo Go 扫码

# 一键启动
StartAll.bat
```

## Architecture

三端架构，共用同一个 SQL Server 数据库：

```
backend/         Flask API 服务 (Python 3.9+, SQLAlchemy, SQL Server 2019)
frontend/        Web 管理后台 (Vue 3 + Element Plus + Vite + ECharts)
mobile-app/      移动端 APP (React Native Expo SDK 54 + TypeScript + Zustand)
```

### Backend Layering

- `backend/app/routes/` — RESTful 蓝图，统一前缀 `/api/v1/`
- `backend/app/services/` — 业务逻辑层（被路由调用）
- `backend/app/models/` — SQLAlchemy ORM 模型
- `backend/app/utils/` — 工具函数（条码生成、Excel 处理、统一响应封装）
- `backend/config.py` — 配置（数据库连接、端口）
- `backend/migrations/` — 数据库初始化 SQL 脚本

### Frontend Structure

- `frontend/src/views/` — 页面组件（Vue 3 组合式 API）
- `frontend/src/api/` — Axios 请求封装（baseURL: `/api/v1`，Vite 代理到后端）
- `frontend/src/components/` — 可复用组件
- `frontend/src/router/` — 路由配置

### Mobile App Structure

- `mobile-app/src/screens/` — 页面组件
- `mobile-app/src/api/` — API 接口层（Axios）
- `mobile-app/src/sync/` — 离线同步引擎（SQLite + 网络恢复自动同步）
- `mobile-app/src/hooks/useCartStore.ts` — 购物车状态（Zustand）
- `mobile-app/src/db/` — 本地 SQLite 数据库
- `mobile-app/src/theme/liquidGlass.ts` — UI 主题样式

## Key Conventions

- **条码规则**: 商品条码 `SP` + YYYYMMDD + 序号；订单号 `XS` + YYYYMMDD + 序号
- **金额字段**: 使用 `Numeric(10, 2)` 对应 DECIMAL(10,2)
- **软删除**: 所有模型使用 `is_active` 字段
- **统一响应**: `{ code, message, data }` 格式，code 200 表示成功
- **分页参数**: `page`、`size`
- **API 前缀**: `/api/v1/`
- **扩展字段**: 数据库表使用 `exp1`~`exp6` 扩展字段（如 `exp1` 在折扣场景存储折扣率小数）
- **Vite 代理**: 前端 `/api` 请求代理到 `http://localhost:16601`

## Database

- 服务器: `172.16.1.166:22626`，数据库: `clothing_inventory_db`
- 驱动: ODBC Driver 17 for SQL Server
- 核心表: `products`, `inventory`, `orders`, `order_details`, `order_price_adjustments`, `system_configs`
- 连接配置在 `backend/config.py`（支持环境变量覆盖）

## Ports

| 服务 | 端口 |
|------|------|
| 后端 API | 16601 |
| Web 管理后台 | 16701 |
| 数据库 | 22626 |

## Mobile App - Offline Sync

移动端支持离线优先模式：无网络时订单保存到 SQLite（synced=0），网络恢复后批量上传（10笔/批，失败重试3次）。同步触发条件：网络恢复、前台激活、每5分钟定时。
