# MOBILE-APP/SRC - 源代码目录

## OVERVIEW

React Native 应用源代码，按功能模块组织，包含 API、组件、页面、状态管理、离线同步等。

## STRUCTURE

```
src/
├── api/               # API 接口层（Axios 实例 + 请求封装）
├── components/        # 可复用 UI 组件
├── config/            # 应用配置（AsyncStorage 持久化）
├── db/                # 本地数据库（SQLite 表结构 + CRUD）
├── hooks/             # 自定义 Hooks（状态管理）
├── navigation/        # 导航配置（Tab + Stack）
├── screens/           # 页面组件
│   ├── setup/         # 首次启动设置
│   ├── sales/         # 销售收银（首页/扫码/结算）
│   ├── orders/        # 订单管理（列表/详情）
│   ├── products/      # 商品管理（列表/表单）
│   └── settings/      # 系统设置
├── sync/              # 离线同步（引擎/管理器）
├── theme/             # 主题配置（liquidGlass）
├── types/             # TypeScript 类型定义
└── utils/             # 工具函数（格式化、条码验证）
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| 新增页面 | `screens/{module}/` | 按业务模块组织 |
| 新增组件 | `components/` | CartItemCard、PriceAdjustModal 等 |
| API 接口 | `api/` | client.ts 为 Axios 实例，其他按模块封装 |
| 状态管理 | `hooks/useCartStore.ts` | Zustand，购物车状态 |
| 离线数据库 | `db/schema.ts` | SQLite 表结构定义 |
| 同步逻辑 | `sync/engine.ts` | 批量上传 + 重试机制 |
| 类型定义 | `types/` | product.ts、order.ts、api.ts |
| 格式化 | `utils/format.ts` | 金额/日期格式化 |

## CONVENTIONS

- **组件命名**: `XxxScreen.tsx`（页面）、`XxxCard.tsx`（组件）、`useXxx.ts`（Hooks）
- **样式**: `StyleSheet.create()`，react-native-paper 组件优先
- **状态**: Zustand 管理全局状态（购物车），Context 管理配置/数据库
- **API 调用**: 统一通过 `api/` 封装，拦截器处理错误

## ANTI-PATTERNS

- **冗余文件**: App.tsx 和 App.js 同时存在

## NOTES

- 主题色: 主色 `#1976D2`，强调色 `#FF9800`
- 批量同步: 每批 10 笔订单，失败重试 3 次
- 同步触发: 网络恢复/前台激活/每5分钟定时
