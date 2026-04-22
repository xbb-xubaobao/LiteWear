# 服装销售 APP

> 服装入库销售管理系统 - 移动端应用（Android + iOS）

## 项目简介

基于 React Native (Expo) 开发的服装销售移动端 APP，支持扫码销售、离线订单、数据同步等功能。与后端 Flask API 配合使用，适用于店内移动销售场景。

## 技术栈

| 类别 | 技术 | 说明 |
|------|------|------|
| **框架** | Expo SDK 54 | React Native 开发框架 |
| **语言** | TypeScript 5.9 | 类型安全 |
| **UI 组件** | react-native-paper 5.15 | Material Design 3 组件库 |
| **导航** | @react-navigation 7 | Tab + Stack 导航结构 |
| **状态管理** | Zustand 5 | 轻量级状态管理（购物车） |
| **HTTP 客户端** | Axios 1.14 | API 请求封装 |
| **扫码** | expo-camera 17 | 条码/二维码扫描 |
| **离线存储** | expo-sqlite 16 | SQLite 本地数据库 |
| **配置存储** | @react-native-async-storage 2.2 | 持久化配置项 |
| **网络监听** | @react-native-community/netinfo 11.4 | 网络状态检测 |

## 项目结构

```
mobile-app/
├── App.tsx                          # 应用入口（Provider 层级 + 加载状态）
├── app.json                         # Expo 配置（权限、包名、图标）
├── package.json                     # 依赖管理
├── tsconfig.json                    # TypeScript 配置
├── index.js                         # 应用入口点
├── assets/                          # 静态资源（图标、启动图）
└── src/
    ├── api/                         # API 接口层
    │   ├── client.ts                # Axios 实例 + 请求/响应拦截器
    │   ├── sales.ts                 # 扫码、订单、价格调整、同步
    │   ├── inventory.ts             # 库存查询
    │   └── configs.ts               # 系统配置
    │
    ├── config/                      # 应用配置
    │   ├── storage.ts               # AsyncStorage 封装（API URL、操作员等）
    │   └── ConfigProvider.tsx       # 配置 Context Provider
    │
    ├── db/                          # 本地数据库层
    │   ├── schema.ts                # SQLite 表结构定义
    │   ├── provider.tsx             # SQLite Provider + 初始化
    │   └── queries.ts               # 离线订单 CRUD 操作
    │
    ├── navigation/                  # 导航配置
    │   ├── AppNavigator.tsx         # 完整导航结构（Root → Tabs → Stacks）
    │   └── types.ts                 # 导航参数类型定义
    │
    ├── screens/                     # 页面组件
    │   ├── setup/
    │   │   └── SetupScreen.tsx      # 首次启动服务器配置
    │   ├── sales/                   # 销售收银模块
    │   │   ├── HomeScreen.tsx       # 销售首页（扫码入口 + 购物车预览）
    │   │   ├── ScanScreen.tsx       # 扫码页（摄像头扫描 + 手动输入）
    │   │   └── CheckoutScreen.tsx   # 结算页（购物车 + 价格调整 + 提交）
    │   ├── orders/                  # 订单管理模块
    │   │   ├── OrderListScreen.tsx  # 订单列表（日期筛选 + 分页）
    │   │   └── OrderDetailScreen.tsx # 订单详情（明细 + 价格调整记录）
    │   └── settings/
    │       └── SettingsScreen.tsx   # 设置页（服务器、操作员、同步、缓存）
    │
    ├── components/                  # 可复用组件
    │   ├── CartItemCard.tsx         # 购物车商品卡片（数量控制、删除）
    │   ├── PriceAdjustModal.tsx     # 价格调整弹窗（单品改价/整单折扣）
    │   ├── BarcodeInput.tsx         # 手动条码输入组件
    │   ├── OrderCard.tsx            # 订单列表卡片
    │   └── SyncBanner.tsx           # 同步状态横幅
    │
    ├── sync/                        # 离线同步模块
    │   ├── engine.ts                # 同步引擎（批量上传 + 重试机制）
    │   └── manager.ts               # 同步管理器（网络/前台/定时触发）
    │
    ├── hooks/                       # 自定义 Hooks
    │   ├── useCartStore.ts          # 购物车状态（Zustand）
    │   └── useNetworkStatus.ts      # 网络状态监听
    │
    ├── types/                       # TypeScript 类型定义
    │   ├── api.ts                   # API 响应信封类型
    │   ├── product.ts               # 商品、库存类型
    │   └── order.ts                 # 订单、明细、价格调整类型
    │
    └── utils/                       # 工具函数
        ├── format.ts                # 金额/日期格式化
        └── barcode.ts               # 条码验证、URL 验证
```

## 功能清单

### 核心功能

| 功能模块 | 功能点 | 说明 |
|----------|--------|------|
| **首次启动** | 服务器地址配置 | 输入后端 API 地址，验证后保存 |
| **扫码销售** | 摄像头扫码 | expo-camera 自动识别条码（EAN13/Code128 等） |
| | 手动输入条码 | 扫码失败时可手动输入条码编号 |
| | 商品识别 | 调用 API 获取商品信息 + 库存状态 |
| | 加入购物车 | 自动合并同款商品数量 |
| **购物车** | 商品列表 | 显示名称、款号、颜色、尺码、单价、数量 |
| | 数量调整 | +/- 按钮控制数量 |
| | 商品删除 | 删除不需要的商品 |
| | 实时计算 | 自动计算商品合计、优惠金额、实收金额 |
| **价格调整** | 单品改价 | 修改指定商品的单价 |
| | 整单折扣 | 百分比折扣（5%/10%/15%/20%/50%）或固定金额折扣 |
| **订单提交** | 在线提交 | 网络正常时直接调用后端 API 创建订单 |
| | 离线保存 | 无网络时保存到本地 SQLite，标记待同步 |
| | 提交确认 | 弹窗确认订单金额后提交 |
| **订单管理** | 订单列表 | 按日期筛选、分页加载、下拉刷新 |
| | 订单详情 | 查看订单信息、商品明细、价格调整记录 |
| | 离线订单 | 显示本地未同步订单及同步状态 |
| **离线同步** | 自动同步 | 网络恢复时自动上传离线订单 |
| | 前台同步 | APP 从后台切回前台时自动同步 |
| | 定时同步 | 每 5 分钟自动检查并同步 |
| | 手动同步 | 设置页手动触发同步 |
| | 批量处理 | 每批 10 笔订单，失败重试 3 次 |
| **设置管理** | 服务器配置 | 查看/修改后端 API 地址 |
| | 操作员信息 | 设置当前操作员姓名 |
| | 同步状态 | 查看待同步数量、最后同步时间 |
| | 清除缓存 | 清除本地所有缓存数据 |
| | 关于信息 | APP 版本号、系统名称 |

### 导航结构

```
App
├── Setup（首次启动，无配置时显示）
└── Main（Tab 导航）
    ├── 销售收银（Tab）
    │   ├── 首页（HomeScreen）
    │   ├── 扫码（ScanScreen）
    │   └── 结算（CheckoutScreen）
    ├── 订单（Tab）
    │   ├── 订单列表（OrderListScreen）
    │   └── 订单详情（OrderDetailScreen）
    └── 设置（Tab）
        └── 设置页（SettingsScreen）
```

## 环境要求

| 项目 | 要求 |
|------|------|
| **Node.js** | 18+ |
| **npm** | 9+ |
| **Expo CLI** | 通过 npx 自动安装 |
| **后端 API** | Flask 服务运行中（默认 `http://172.16.1.166:16601`） |

### 开发环境

- **Expo Go**（推荐）：手机安装 Expo Go APP，扫码即可预览
- **Android 模拟器**：Android Studio 自带模拟器
- **iOS 模拟器**：macOS + Xcode

### 生产构建

- **Android APK**：`eas build --platform android`
- **iOS IPA**：`eas build --platform ios`（需 Apple 开发者账号）

## 快速开始

### 1. 安装依赖

```bash
cd mobile-app
npm install
```

### 2. 启动开发服务器

```bash
# 方式一：交互式菜单（推荐）
npx expo start

# 方式二：直接启动到 Android
npm run android

# 方式三：直接启动到 iOS
npm run ios

# 方式四：Web 预览
npm run web
```

### 3. 在设备上预览

1. 手机安装 **Expo Go**（App Store / Google Play）
2. 确保手机和电脑在同一局域网
3. 扫描终端显示的二维码
4. 首次启动配置服务器地址（如 `http://172.16.1.166:16601`）

### 4. 在模拟器上运行

```bash
# Android 模拟器
npx expo start --android

# iOS 模拟器（需 macOS）
npx expo start --ios
```

## 配置说明

### 后端 API 地址

首次启动时通过界面配置，也可修改默认值：

```typescript
// src/config/storage.ts
export const DEFAULT_API_URL = 'http://172.16.1.166:16601';
```

### 条码格式

- 商品条码：`SP` + 8位日期 + 3位序号（如 `SP20260331001`）
- 订单号：`XS` + 8位日期 + 3位序号（如 `XS20260331001`）

### 支持的条码类型

- EAN-13
- EAN-8
- Code 128
- Code 39
- UPC-E
- UPC-A
- QR Code

## 离线同步机制

### 工作流程

```
用户提交订单
    ↓
检查网络连接
    ↓
┌─────────┬─────────┐
│  在线   │  离线   │
│         │         │
│ 调用API │ 保存SQLite│
│ 创建订单│ 标记synced=0│
│         │         │
└────┬────┴────┬────┘
     │         │
     ↓         ↓
  订单成功  等待同步
             ↓
    ┌────────┴────────┐
    │                 │
 网络恢复        前台激活/定时
    │                 │
    └────────┬────────┘
             ↓
    批量上传（10笔/批）
             ↓
    成功后标记 synced=1
```

### 同步触发条件

| 触发条件 | 说明 |
|----------|------|
| 网络恢复 | NetInfo 检测到网络从断开变为连接 |
| APP 前台 | AppState 从 background 变为 active |
| 定时检查 | 每 5 分钟自动检查 |
| 手动触发 | 设置页点击"同步"按钮 |

### 防并发机制

- 使用 `syncLock` 锁防止并发同步
- 同步间隔 3 秒防抖
- 每批 10 笔订单，失败重试 3 次

## 构建生产版本

### 使用 EAS Build（推荐）

```bash
# 安装 EAS CLI
npm install -g eas-cli

# 登录 Expo 账号
eas login

# 配置 EAS（首次）
eas build:configure

# 构建 Android APK
eas build --platform android --profile preview

# 构建 iOS IPA
eas build --platform ios --profile preview
```

### 本地构建

```bash
# Android APK
eas build --platform android --local

# iOS IPA（需 macOS）
eas build --platform ios --local
```

## API 接口依赖

APP 依赖后端以下 API（需确保后端服务正常运行）：

| 方法 | 端点 | 用途 |
|------|------|------|
| GET | `/api/v1/sales/scan?barcode=` | 扫码识别商品 |
| POST | `/api/v1/sales/orders` | 创建销售订单 |
| GET | `/api/v1/sales/orders` | 获取订单列表 |
| GET | `/api/v1/sales/orders/{id}` | 获取订单详情 |
| POST | `/api/v1/sales/orders/{id}/adjust-price` | 价格调整 |
| POST | `/api/v1/sales/sync/orders` | 离线订单同步 |
| GET | `/api/v1/configs` | 获取系统配置 |
| PUT | `/api/v1/configs` | 更新系统配置 |

## 开发约定

### 代码规范

- 使用 TypeScript strict 模式
- 组件使用函数式 + Hooks 写法
- 状态管理使用 Zustand（购物车）
- API 调用统一通过 `src/api/` 封装
- 所有金额使用 `formatCurrency()` 格式化

### 组件命名

- 页面组件：`XxxScreen.tsx`（PascalCase）
- 可复用组件：`XxxCard.tsx` / `XxxModal.tsx` / `XxxInput.tsx`
- Hooks：`useXxx.ts`
- 工具函数：小写 + 驼峰

### 样式约定

- 使用 StyleSheet.create() 定义样式
- react-native-paper 组件优先
- 主题色：主色 `#1976D2`，强调色 `#FF9800`

## 常见问题

### 1. 扫码无法识别

- 确保摄像头权限已授予
- 检查条码是否清晰、完整
- 尝试手动输入条码（点击"手动输入条码"）

### 2. 离线订单未同步

- 检查网络连接是否正常
- 确认服务器地址配置正确
- 在设置页手动触发同步
- 查看同步横幅的待同步数量

### 3. 无法连接后端

- 确认后端服务已启动（访问 `http://IP:16601/health`）
- 检查手机和服务器是否在同一局域网
- 确认服务器地址配置正确（设置页可查看/修改）
- 检查防火墙是否开放端口 16601

### 4. Expo Go 无法加载

- 确保 Node.js 版本 >= 18
- 删除 `node_modules` 后重新 `npm install`
- 清除 Expo 缓存：`npx expo start -c`

## 更新日志

### v1.0.2 (2026-04-22)

- ✅ 新增商品管理模块（商品列表、新增商品、编辑商品、删除商品）
- ✅ 新增第 4 个 Tab "商品"（tshirt-crew-outline 图标）
- ✅ 商品列表支持关键词搜索、下拉刷新、分页加载
- ✅ 商品表单支持款号自动生成、面料信息（五组面料+比例）、等级（默认"合格品"）、产地（默认"中国"）
- ✅ 商品卡片支持库存状态显示（充足/不足/无货）、类别/颜色/尺码标签
- ✅ 删除商品弹窗确认，圆角优化
- ✅ 优化：移除商品卡片边框动画，统一界面风格
- ✅ 优化：表单输入框高度、圆角、颜色调整

### v1.0.1 (2026-04-22)

- 🐛 修复：API 错误信息显示逻辑，优先显示接口返回的错误提示
- 🔧 优化：移除未使用的界面代码（CheckoutScreen、SyncBanner、GlassCard）
- ✅ 订单列表 / 订单详情
- ✅ 设置管理（服务器、操作员、缓存）

### v1.0.0 (2026-04-07)

- ✅ 首次启动服务器配置
- ✅ 扫码识别商品（expo-camera）
- ✅ 购物车管理（Zustand）
- ✅ 单品改价 / 整单折扣
- ✅ 在线订单提交
- ✅ 离线订单保存（SQLite）
- ✅ 自动同步（网络/前台/定时）
- ✅ 订单列表 / 订单详情
- ✅ 设置管理（服务器、操作员、缓存）

## 相关项目

| 项目 | 路径 | 说明 |
|------|------|------|
| **后端 API** | `../backend/` | Flask + SQL Server |
| **Web 管理后台** | `../frontend/` | Vue 3 + Element Plus |
| **开发规划** | `../服装入库销售管理系统开发规划文档.md` | 项目规划文档 |
| **部署指南** | `../部署指南.md` | 部署说明文档 |

## 许可证

内部使用
