# FRONTEND - Vue 3 管理后台

## OVERVIEW

Vue 3 + Element Plus Web 管理后台，提供商品管理、库存管理、订单管理、数据看板等功能。

## STRUCTURE

```
frontend/
├── src/
│   ├── api/           # Axios 请求封装
│   ├── views/         # 页面组件
│   ├── components/    # 可复用组件
│   ├── router/        # 路由配置
│   ├── App.vue        # 根组件
│   └── main.js        # 入口文件
├── index.html
├── package.json
├── vite.config.js     # Vite 配置（含 API 代理）
└── start.bat          # Windows 启动脚本
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| 新增页面 | `src/views/` | Vue 3 `<script setup>` 组合式 API |
| API 接口封装 | `src/api/` | 按模块组织，基于 `request.js` 的 axios 实例 |
| 路由配置 | `src/router/` | Vue Router 4 |
| UI 组件 | Element Plus | 表格、表单、分页等 |
| 图表 | ECharts | 数据看板可视化 |

## CONVENTIONS

- **组件风格**: Vue 3 `<script setup>` 组合式 API
- **UI 框架**: Element Plus 组件优先
- **表格分页**: Element Plus `el-pagination`
- **表单校验**: `el-form` rules
- **代理配置**: Vite 将 `/api` 转发到 `http://localhost:16601`

## ANTI-PATTERNS

- **无类型系统**: 使用 JavaScript 而非 TypeScript

## COMMANDS

```bash
# 安装依赖
npm install

# 开发模式
npm run dev  # 或 start.bat

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

## NOTES

- 端口: 16701
- Node.js 版本: 18+
- 构建工具: Vite 5
- 包管理: npm
