# PROJECT KNOWLEDGE BASE

**Generated:** 2026-05-06 14:36:32
**Commit:** 677ecb2
**Branch:** master

## OVERVIEW

服装入库销售管理系统 - 轻量级服装库存销售管理系统，支持库存管理、条码化销售和基础数据看板。系统由后端 API、Web 管理后台和移动端 APP 三部分组成。

## STRUCTURE

```
X_2603311/
├── backend/          # Flask API 服务 (Python 3.9+)
├── frontend/         # Vue 3 管理后台 (Element Plus)
├── mobile-app/       # React Native 移动端 (Expo SDK 54)
├── docs/             # 文档
├── 部署指南.md        # 部署说明
├── 服装入库销售管理系统开发规划文档.md  # 开发规划
└── StartAll.bat      # 一键启动脚本
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| 后端 API 开发 | `backend/app/routes/` | RESTful API，统一 `/api/v1` 前缀 |
| 业务逻辑 | `backend/app/services/` | 服务层，被路由调用 |
| 数据模型 | `backend/app/models/` | SQLAlchemy ORM 模型 |
| 前端页面 | `frontend/src/views/` | Vue 3 组合式 API |
| 前端 API 封装 | `frontend/src/api/` | Axios 请求封装 |
| 移动端页面 | `mobile-app/src/screens/` | React Native 页面组件 |
| 移动端组件 | `mobile-app/src/components/` | 可复用组件 |
| 离线同步 | `mobile-app/src/sync/` | SQLite + 网络同步引擎 |
| 数据库初始化 | `backend/migrations/` | SQL Server 初始化脚本 |

## CODE MAP

| Symbol | Type | Location | Role |
|--------|------|----------|------|
| Product | Model | backend/app/models/product.py | 商品信息（条码、款号、面料） |
| Inventory | Model | backend/app/models/inventory.py | 库存记录（在库/已售） |
| Order | Model | backend/app/models/order.py | 销售订单 |
| OrderDetail | Model | backend/app/models/order_detail.py | 订单明细 |
| ProductService | Service | backend/app/services/product_service.py | 商品 CRUD、条码生成 |
| SalesService | Service | backend/app/services/sales_service.py | 订单创建、价格调整 |
| useCartStore | Hook | mobile-app/src/hooks/useCartStore.ts | 购物车状态（Zustand） |
| AppNavigator | Component | mobile-app/src/navigation/AppNavigator.tsx | 导航结构 |

## CONVENTIONS

- **条码规则**: 商品条码 `SP` + YYYYMMDD + 序号，订单号 `XS` + YYYYMMDD + 序号
- **金额字段**: 使用 `Numeric(10, 2)` 对应 DECIMAL(10,2)
- **软删除**: 所有模型使用 `is_active` 字段
- **统一响应**: `{ code, message, data }` 格式
- **分页参数**: `page`, `size`
- **API 前缀**: `/api/v1/`

## ANTI-PATTERNS (THIS PROJECT)

- **无 CI/CD 配置**: 没有 GitHub Actions、Makefile、Docker
- **无测试代码**: 后端有 pytest 依赖但无测试文件
- **无代码规范配置**: 无 .eslintrc、.editorconfig、pyproject.toml
- **冗余文件**: mobile-app 同时存在 App.tsx 和 App.js

## UNIQUE STYLES

- **离线优先**: 移动端支持 SQLite 离线存储 + 自动同步
- **手动启动**: 各模块通过 start.bat 脚本启动
- **多端架构**: 后端(Flask) + 前端(Vue 3) + 移动端(React Native)

## COMMANDS

```bash
# 后端启动
cd backend && python run.py  # 或 start.bat

# 前端启动
cd frontend && npm install && npm run dev  # 或 start.bat

# 移动端启动
cd mobile-app && npm install && npx expo start  # 或 start.bat

# 一键启动
StartAll.bat
```

## NOTES

- 数据库: SQL Server 2019，连接地址 `172.16.1.166:22626`
- 后端端口: 16601
- 前端端口: 16701
- 移动端默认 API: `http://172.16.1.166:16601`
- 开发阶段: v1.3.8，第五阶段（测试优化、部署上线）进行中
