# 服装入库销售管理系统

一套轻量级服装库存销售管理系统，支持库存管理、条码化销售和基础数据看板。系统由 **后端 API**、**Web 管理后台** 和 **移动端 APP** 三部分组成，适用于单人或小团队（3-5人）的服装店内销售场景。

## 项目架构

```
X_2603311/
├── backend/          # 后端 API 服务（Flask + SQL Server）
├── frontend/         # Web 管理后台（Vue 3 + Element Plus）
├── mobile-app/       # 移动端 APP（React Native + Expo）
├── 服装入库销售管理系统开发规划文档.md
├── 部署指南.md
└── README.md
```

---

## 一、后端 API（/backend）

### 技术栈

| 项目 | 技术 |
|------|------|
| 框架 | Flask (Python 3.9+) |
| 数据库 | SQL Server 2019 |
| ORM | SQLAlchemy |
| Excel | openpyxl |

### 目录结构

```
backend/
├── app/
│   ├── models/            # 数据模型（Product, Order, Inventory 等）
│   ├── routes/            # RESTful API 路由（/api/v1/*）
│   ├── services/          # 业务逻辑层
│   └── utils/             # 工具函数（条码生成、Excel处理、响应封装）
├── migrations/            # 数据库初始化脚本
├── exports/               # 导出的 Excel 文件
├── uploads/               # 上传的 Excel 文件
├── config.py              # 配置（数据库连接、端口）
├── requirements.txt       # Python 依赖
├── run.py                 # 启动入口
└── start.bat              # Windows 启动脚本
```

### 核心 API

| 模块 | 端点 | 说明 |
|------|------|------|
| 商品管理 | `GET/POST/PUT/DELETE /api/v1/products` | 商品 CRUD |
| | `POST /api/v1/products/import` | Excel 批量导入 |
| | `GET /api/v1/products/export` | 导出标签数据 |
| 库存管理 | `GET /api/v1/inventory` | 库存查询 |
| | `POST /api/v1/inventory/update` | 库存更新 |
| | `GET /api/v1/inventory/check` | 库存盘点 |
| 销售收银 | `GET /api/v1/sales/scan?barcode=` | 扫码识别商品 |
| | `POST /api/v1/sales/orders` | 创建销售订单 |
| | `GET /api/v1/sales/orders` | 订单列表 |
| | `POST /api/v1/sales/orders/{id}/adjust-price` | 价格调整 |
| | `DELETE /api/v1/sales/orders/{id}/details/{detail_id}` | 删除订单明细（退款） |
| | `POST /api/v1/sales/sync/orders` | 离线订单同步 |
| 报表统计 | `GET /api/v1/reports/dashboard/summary` | 看板统计 |
| | `GET /api/v1/reports/sales` | 销售报表 |
| | `GET /api/v1/reports/financial` | 财务报表 |
| 系统配置 | `GET/PUT /api/v1/configs` | 系统参数配置 |

### 启动方式

```bash
cd backend
# 双击 start.bat 或命令行：
python run.py
# 服务地址: http://localhost:16601
# 健康检查: http://localhost:16601/health
```

---

## 二、Web 管理后台（/frontend）

### 技术栈

| 项目 | 技术 |
|------|------|
| 框架 | Vue 3（组合式 API） |
| UI 组件 | Element Plus |
| 构建工具 | Vite |
| 图表 | ECharts |
| HTTP 客户端 | Axios |

### 目录结构

```
frontend/
├── src/
│   ├── api/               # API 接口封装
│   ├── views/             # 页面组件
│   ├── components/        # 可复用组件
│   ├── router/            # 路由配置
│   ├── App.vue            # 根组件
│   └── main.js            # 入口文件
├── index.html
├── package.json
├── vite.config.js         # Vite 配置（含 API 代理）
└── start.bat              # Windows 启动脚本
```

### 功能模块

| 模块 | 页面 | 说明 |
|------|------|------|
| 商品管理 | 商品列表、新增、编辑 | CRUD + 条码生成 + Excel 导入导出 |
| 库存管理 | 库存查询、盘点 | 实时库存、入库/出库操作 |
| 订单管理 | 订单列表、订单详情 | 订单查询、价格调整记录追溯 |
| 数据看板 | 看板统计 | 库存/销售/毛利可视化图表 |
| 报表中心 | 销售/财务/库存报表 | 数据导出 |
| 系统配置 | 配置管理 | 系统参数设置 |

### 启动方式

```bash
cd frontend
# 双击 start.bat 或命令行：
npm install  # 首次运行
npm run dev
# 访问地址: http://localhost:16701
# Vite 代理将 /api 转发到后端 http://localhost:16601
```

---

## 三、移动端 APP（/mobile-app）

### 技术栈

| 项目 | 技术 |
|------|------|
| 框架 | React Native (Expo SDK 54) |
| 语言 | TypeScript 5.9 |
| UI 组件 | react-native-paper (Material Design 3) |
| 导航 | @react-navigation 7 |
| 状态管理 | Zustand 5 |
| 扫码 | expo-camera 17 |
| 离线存储 | expo-sqlite 16 |
| 网络监听 | @react-native-community/netinfo |

### 目录结构

```
mobile-app/
├── App.tsx                          # 应用入口
├── app.json                         # Expo 配置
├── src/
│   ├── api/                         # API 接口层（Axios）
│   ├── config/                      # 应用配置（AsyncStorage）
│   ├── db/                          # 本地数据库（SQLite）
│   ├── navigation/                  # 导航配置
│   ├── screens/                     # 页面组件
│   │   ├── setup/                   # 首次启动设置
│   │   ├── sales/                   # 销售收银（首页/扫码/结算）
│   │   ├── orders/                  # 订单管理（列表/详情）
│   │   └── settings/                # 系统设置
│   ├── components/                  # 可复用组件
│   ├── sync/                        # 离线同步（引擎/管理器）
│   ├── hooks/                       # 自定义 Hooks
│   ├── types/                       # TypeScript 类型定义
│   └── utils/                       # 工具函数
└── README.md                        # APP 详细说明
```

### 核心功能

| 功能 | 说明 |
|------|------|
| 扫码销售 | expo-camera 自动识别条码，支持手动输入 |
| 购物车 | 商品添加、数量调整、实时计算 |
| 价格调整 | 单品改价、整单折扣（百分比/固定金额） |
| 在线提交 | 网络正常时直接调用后端 API |
| 离线保存 | 无网络时保存到 SQLite，标记待同步 |
| 自动同步 | 网络恢复/前台激活/每5分钟定时触发 |
| 订单管理 | 订单列表（日期筛选）、订单详情、单商品退款 |
| 设置管理 | 服务器地址、操作员信息、缓存清理 |

### 启动方式

```bash
cd mobile-app
npm install
npx expo start
# 手机安装 Expo Go 扫码预览
# 或使用模拟器：npx expo start --android / --ios
```

### 离线同步机制

```
用户提交订单 → 检查网络
  ├─ 在线 → 调用后端 API 创建订单
  └─ 离线 → 保存 SQLite（synced=0）
              ↓
    网络恢复/前台激活/定时检查
              ↓
    批量上传（10笔/批，失败重试3次）
              ↓
    成功后标记 synced=1
```

---

## 数据库设计

### 核心表

| 表名 | 说明 |
|------|------|
| products | 商品信息（条码、款号、面料、价格等） |
| inventory | 库存记录（在库/已售数量） |
| orders | 销售订单（订单号、金额、支付状态） |
| order_details | 订单明细（商品、数量、单价） |
| order_price_adjustments | 价格调整记录 |
| system_configs | 系统配置项 |

### 数据库连接

- 服务器: `172.16.1.166:22626`
- 数据库: `clothing_inventory_db`
- 初始化脚本: `backend/migrations/init_schema.sql`

---

## 快速开始

### 1. 初始化数据库

使用 SQL Server Management Studio 执行 `backend/migrations/init_schema.sql`

### 2. 启动后端

```bash
cd backend
python run.py
# 服务地址: http://localhost:16601
```

### 3. 启动 Web 管理后台

```bash
cd frontend
npm install  # 首次
npm run dev
# 访问地址: http://localhost:16701
```

### 4. 启动移动端 APP

```bash
cd mobile-app
npm install  # 首次
npx expo start
# 手机安装 Expo Go 扫码预览
```

---

## 开发里程碑

| 阶段 | 内容 | 状态 |
|------|------|------|
| 第一阶段 | 基础框架搭建、数据库建表 | ✅ 完成 |
| 第二阶段 | 商品入库、条码导出、库存管理 | ✅ 完成 |
| 第三阶段 | APP扫码销售、价格调整、离线同步 | ✅ 完成 |
| 第四阶段 | 数据看板、报表导出 | ✅ 完成 |
| 第五阶段 | 测试优化、部署上线 | 进行中 |

---

## 条码编号规则

- 商品条码: `SP` + 日期(YYYYMMDD) + 序号 (如 `SP20260331001`)
- 订单号: `XS` + 日期(YYYYMMDD) + 序号 (如 `XS20260331001`)

---

## 更新日志

### v1.3.14 (2026-05-15)

**后端 - 订单明细模型增强**:
- OrderDetail.to_dict() 新增 sale_price（原价）和 purchase_price（进货价）字段返回

**前端 - 订单详情页重构**:
- 订单信息区域新增客户名、联系方式、款数、件数字段
- 新增进货金额、利润金额、利润率、毛利率显示（基于实收金额和进货成本计算）
- 支付状态和订单状态分离显示，支持未支付/已支付/部分支付/退款、确认/发货/完成/取消状态标签
- 新增快递单号、操作员、备注字段显示
- 返回按钮添加 ArrowLeft 图标

**前端 - 订单明细表格优化**:
- 列名修正：product_style_no → style_no、product_color → color、product_size → size
- 新增"原价"列（显示商品原价，划线样式）
- 售价列标题从"单价"改为"售价"，改价商品红色高亮显示
- 新增利润/亏损、成本、原价、改价样式

### v1.3.13 (2026-05-13)

**前端 - 商品列表功能增强**:
- 新增"利润"和"利润率"两列显示，直观展示每件商品的盈利情况
- 操作按钮组重构：编辑/复制/删除改为图标+文字按钮样式
- 商品编辑表单新增利润预览区域，实时显示利润、利润率、毛利率
- 复制功能优化：支持从行数据直接复制商品信息

**前端 - 订单列表 UI 优化**:
- 操作按钮统一改为图标按钮样式（el-icon）
- 按钮添加 margin-right 样式优化

**前端 - 页面图标系统升级**:
- 商品导入页面图标更新：ArrowLeft、Upload、Download、RefreshRight
- 库存盘点页面引入 Element Plus 图标系统

**前端 - 搜索栏布局优化**:
- 日期选择器新增快捷日期选项（dateShortcuts）
- 搜索区域重新布局，提升用户体验

**前端 - 样式系统优化**:
- App.vue 新增通用 action-btn 样式类
- 统计卡片数字颜色优化（红色高亮在库浼舵暟）
- 统计标签文字修正（销售额分析 → 金额分析）
- 统计分组标题优化（实际成交 → 成交分析）
- 商品列表标签字号调整为 14px

**新增工具模块**:
- `frontend/src/utils/dateShortcuts.js` - 日期选择器快捷选项配置

### v1.3.12 (2026-05-11)

**前端 - UI设计系统重构**:
- 前端版本更新至 v1.3.11
- 侧边栏导航图标重构：从 emoji 图标改为 Element Plus 官方图标组件（DataAnalysis、Goods、Box、List、TrendCharts、PieChart、Setting）
- 侧边栏 Logo 图标改为 ShoppingBag 图标
- 顶部导航折叠按钮改为 Fold/Expand 图标

**前端 - CSS变量系统优化**:
- 字体系统：移除外部字体引入，改为系统原生字体栈（-apple-system、PingFang SC、Microsoft YaHei）
- 背景色微调：--color-bg-warm 从 #F5F4F0 改为 #F4F2EA
- 悬停背景色：--color-bg-hover 从 rgba 透明改为实色 #F4F2EA
- 移除 --shadow-glow 光晕阴影变量

**前端 - 组件样式简化**:
- 移除所有 linear-gradient 渐变效果，改为纯色背景
- 移除统计卡片顶部渐变边框装饰
- 移除侧边栏渐变叠加层
- 间距系统优化：多处 padding/margin 从 space-xl 缩减为 space-md
- 页面标题图标尺寸标准化（20px）

**前端 - 对话框样式重构**:
- 圆角从 radius-xl 调整为 radius-lg
- 对话框头部添加标题左侧竖线装饰（accent色）
- 关闭按钮优化：添加圆角和悬停背景效果
- 底部按钮区域背景色改为 --color-bg-warm
- 遮罩层添加毛玻璃效果（backdrop-filter: blur）

**前端 - 导航菜单优化**:
- 菜单项激活逻辑简化：移除报表菜单的合并激活判断
- 导航标签字体加粗（500 → 600）、字号增大（13px → 15px）
- 折叠按钮移除边框

**前端 - 表格组件优化**:
- 新增表格背景色变量覆盖（el-table-bg-color、el-table-tr-bg-color）

**商品列表统计卡片**:
- 统计标签文字修正（总在库款数 → 在库款数）
- 在库款数数值添加 sale 样式类（红色高亮）
- 卡片最小宽度从 80px 缩减为 60px
- 间距优化：padding、margin 微调

### v1.3.11 (2026-05-09)

**后端 - 订单明细退款接口**:
- 新增 `DELETE /api/v1/sales/orders/{order_id}/details/{detail_id}` 接口，支持删除订单中的单个商品明细
- `OrderService.remove_order_detail()` 方法：恢复商品库存、重新计算订单金额和折扣
- 若订单只剩最后一件商品，删除明细后自动删除整个订单
- 正确处理单品改价和整单折扣的重算逻辑

**移动端 API (sales.ts)**:
- 新增 `removeOrderDetail` 接口：删除订单明细（退款单个商品）

**移动端 - SwipeableRow 组件**:
- 新增 `SwipeableRow.tsx` 可滑动操作组件，支持左右滑动触发自定义操作

**移动端 - 订单详情增强**:
- 订单商品支持左滑退款操作（SwipeableRow 集成）
- 退款确认对话框：展示退款商品、恢复库存数量、退还金额
- 整单折扣场景下退还金额自动按折扣比例计算
- 退款后自动刷新订单详情，最后一件商品退款后自动返回列表
- 单品改价商品价格显示优化：原价划线 + 调整后价格
- 商品小计颜色改为主题色（primary），单价颜色调整
- LGIcon 新增 `undo` 图标映射

**移动端 - Order 类型扩展**:
- `PriceAdjustment` 类型新增 `exp1` 字段（折扣率小数）

### v1.3.10 (2026-05-06)

**后端 - 折扣计算逻辑重构**:
- 重构 `OrderService.create_order()` 折扣计算逻辑
- 区分单品改价折扣和整单折扣：总折扣 = 单品改价差值 + 整单折扣
- `total_amount` 字段修正为商品原价合计（不含改价）
- 整单折扣记录新增 `exp1` 字段存储精确折扣率小数
- 修复整单折扣率计算：基于单品调整后金额计算折扣率

**后端 - 数据库字典文档更新**:
- 完善各表 `exp1~exp6` 扩展字段说明
- `order_price_adjustments` 表 `exp1` 字段说明为"折扣率小数（如0.8表示八折）"

**移动端 - 购物车折扣计算增强**:
- `useCartStore` 新增 `originalTotalAmount()` 计算商品原价合计
- `useCartStore` 新增 `singleItemDiscount()` 计算单品改价总差值
- `useCartStore` 新增 `totalDiscount()` 计算总折扣（含单品改价+整单折扣）
- 折扣显示支持负数（退款场景）

**移动端 - HomeScreen 订单提交优化**:
- 提交订单时使用 `originalTotalAmount` 和 `totalDiscount`
- 折扣金额显示优化：支持负数折扣显示为"+金额"（退款场景）
- 折扣金额颜色改为红色（error色）

**移动端 - 折扣判断条件优化**:
- `OrderCard` 和 `OrderDetailScreen` 折扣判断从 `> 0` 改为 `!= 0`
- 支持显示负数折扣（退款订单）

### v1.3.9 (2026-05-06)

**后端 - 订单状态管理增强**:
- Order 模型新增 `order_status` 字段（confirmed/shipped/completed/cancelled）
- Order.to_dict() 返回数据新增 `order_status` 字段
- OrderService.create_order() 支持 `payment_status` 和 `order_status` 参数创建订单
- OrderService.update_order() 支持更新订单的支付状态和订单状态

**移动端 - 新增状态配置模块**:
- 新增 `statusConfig.ts` 状态配置文件
- 统一管理 PaymentStatus 和 OrderStatus 的颜色、标签、背景色配置
- 新增 `clipboard-check` 图标映射

**移动端 - Order 类型扩展**:
- 新增 `PaymentStatus` 类型：unpaid/paid/partial/refunded/cancelled
- 新增 `OrderStatus` 类型：confirmed/shipped/completed/cancelled
- Order 接口和 OfflineOrder 接口新增 `order_status` 字段

**移动端 - OrderCard 组件增强**:
- 同时显示支付状态和订单状态标签
- 布局优化：状态标签横向排列

**移动端 - OrderDetailScreen 增强**:
- 支持编辑订单状态和支付状态
- 新增状态选择按钮组（支付状态：未支付/已支付/部分支付；订单状态：确认/发货/完成/取消）
- 编辑/取消按钮样式优化

**移动端 - OrderListScreen 优化**:
- 订单统计优化：只统计已支付且非取消状态的订单金额
- 显示收入订单数量（"共 X 笔，收入 Y 笔"）

**移动端 - HomeScreen 订单确认增强**:
- 订单确认对话框新增支付状态选择（未支付/已支付/部分支付）
- 订单确认对话框新增订单状态选择（确认/发货/完成）
- 提交订单时传递 payment_status 和 order_status 参数

### v1.3.8 (2026-04-30)

**后端 - 订单管理增强**:
- 新增 `PUT /api/v1/sales/orders/{id}` 接口，支持更新订单信息（客户姓名、联系电话、快递单号、备注）
- 新增 `DELETE /api/v1/sales/orders/{id}` 接口，支持退单功能
- 退单时自动恢复商品库存数量

**移动端 API (sales.ts)**:
- 新增 `updateOrderInfo` 接口：更新订单信息
- 新增 `cancelOrder` 接口：取消订单

**移动端 - 订单详情增强**:
- 新增订单信息编辑功能：客户姓名、联系电话、快递单号、备注支持页面直接修改
- 新增退单功能：支持取消订单，自动恢复商品库存
- 编辑/退单按钮显示优化
- 退单确认对话框，展示退单影响说明

**移动端 - 订单列表优化**:
- 页面加载逻辑优化，使用 `useFocusEffect` 替代 `useEffect`，确保页面聚焦时自动刷新

### v1.3.7 (2026-04-30)

**后端 - 订单折扣显示优化**:
- 整单折扣reason显示优化，显示折扣率（如：整单8折 优惠 20.00元）

**移动端 - 商品表单增强**:
- 分类选择器重构：新增快捷分类选项（T恤、衬衫、裤子、裙子、外套等）
- 新增自定义分类输入功能
- 选中状态视觉优化：添加选中徽章样式
- 面料信息优化：新增面料比例汇总显示，实时校验是否为100%
- 输入框样式优化：高度调整、圆角优化
- 提交按钮样式优化：高度增加、添加阴影
- 错误提示样式优化

**移动端 - 订单列表优化**:
- 搜索按钮字体加粗优化

### v1.3.6 (2026-04-30)

**后端 - 订单价格调整修复**:
- 修复 `OrderService.create_order()` 中整单折扣的价格调整记录计算逻辑
- `adjusted_price` 修正为 `final_amount`（实收金额）

**移动端 - UI 组件增强**:
- 新增 `FontAwesome6` 图标库支持
- 新增 `tshirt` 服装图标
- `CartItemCard` 组件添加商品图标显示
- `ProductCard` 组件添加商品图标显示

**移动端 - 订单列表增强**:
- 新增快捷日期筛选按钮：当天、三天、一周、本月
- 优化空状态显示样式
- 优化日期选择器布局和间距

**移动端 - 订单详情优化**:
- 优化价格调整记录的显示样式
- 调整卡片内边距

**移动端 - 商品列表优化**:
- 搜索时显示加载状态（ActivityIndicator）
- 优化列表头部布局从 FlatList Header 移到外部

**移动端 - 销售首页**:
- 扫码图标尺寸从 32 放大至 36

### v1.3.5 (2026-04-28)

**后端 - 订单服务重构，支持单品改价记录**:
- `OrderService.create_order()` 重构，支持单品改价调整
- 新增 `price_adjustments` 参数，单品改价单独记录折扣金额
- 计算逻辑：总折扣 = 整单折扣 + 单品改价差值合计
- `Order.to_dict()` 新增 `total_quantity` 字段（订单商品总件数）
- 单品改价记录到 `order_price_adjustments` 表（adjustment_type: '单品改价'）
- 整单折扣记录调整：记录整单优惠金额

**移动端 - 购物车价格调整机制重构**:
- `useCartStore` 新增 `priceAdjustments` 状态
- `updateItemPrice` 方法重构：改价时同步更新 `priceAdjustments` 记录
- 新增 `getItemsForSubmission` 返回 `original_price` 字段
- 新增 `getPriceAdjustments()` 方法获取价格调整记录
- `clearCart` 时清空 `priceAdjustments`

**移动端 - 订单提交重构**:
- `HomeScreen` 提交订单时传递 `price_adjustments` 参数
- `sales.ts` 接口参数支持 `price_adjustments`
- `Order` 类型新增 `total_quantity` 字段

**移动端 (OrderDetailScreen)**:
- 显示订单商品总件数 `totalQuantity`（而非商品种类数）

### v1.3.4 (2026-04-28)

**移动端 - 新增 DatePicker 组件**:
- 新增独立 `DatePicker.tsx` 组件
- 支持单个日期选择，替代原有的 Modal 日期选择器
- 独立的开始/结束日期选择器

**移动端 - Order 类型扩展**:
- `order.ts` 新增客户信息字段：`customer_name`、`express_no`、`contact_phone`、`remarks`
- 支持订单关联客户姓名、快递单号、联系电话、备注信息

**移动端 (OrderListScreen)**:
- 日期筛选器重构，用独立 DatePicker 组件替代 Modal
- 样式全面优化：日期标签、输入框、按钮布局调整
- 移除 modalContainer/modalTitle/modalDateSection 等废弃样式

**移动端 (OrderDetailScreen)**:
- 订单详情样式全面重构
- 商品信息区域优化：款号/颜色/尺码标签样式改进
- 价格显示优化：原价划线、新价格突出显示
- 分隔线高度统一调整为1px
- 订单汇总区域字体加粗放大

**移动端 - 日期格式化优化**:
- `format.ts` 的 `formatDateTime()` 和 `formatTimestamp()` 新增 `hour12: false`
- 统一使用24小时制显示时间

**移动端 (LGIcon/OrderCard)**:
- LGIcon 组件样式改进
- OrderCard 组件样式优化

### v1.3.3 (2026-04-24)

**后端**:
- Order 模型新增 `customer_name`（客户姓名）、`express_no`（快递单号）、`contact_phone`（联系电话）、`remarks`（备注）字段
- OrderService.create_order() 支持新字段并保存到数据库
- 新增数据库迁移脚本 `add_order_fields.sql`

**移动端 - 新增 LGIcon 组件**:
- 创建统一图标组件 `LGIcon`，统一管理图标库映射
- 替代散落的 IconButton，提供一致的图标使用方式
- 支持 MaterialCommunityIcons/Ionicons/AntDesign 等多种图标库

**移动端 (HomeScreen)**:
- 订单确认对话框重构，新增客户信息录入
  - 客户姓名、联系电话、快递单号、备注字段
  - 对话框支持滚动，表单布局优化
  - 实收金额样式放大突出显示

**移动端 - 主题优化**:
- `liquidGlass.ts` 新增 white/black/red 颜色常量
- borderSubtle 调整 (0.06 → 0.1)，增强边框可见度
- bgInput 颜色调整为浅紫色背景

**移动端 - 各页面图标替换**:
- ScanScreen/SettingsScreen/SetupScreen 图标替换为 LGIcon
- 按钮内边距和样式微调

**移动端 - 其他优化**:
- CartItemCard 样式优化
- ProductCard 样式优化
- AppNavigator 底部导航优化

### v1.3.2 (2026-04-24)

**移动端 (PriceAdjustModal)**:
- 整单折扣和单品改价TAB互换位置，默认显示整单折扣
- 折扣按钮改为支付比例快捷选择：98%/97%/96%/95%/93%/92%/90%/88%/85%/80%/70%/60%/50%
- 折扣计算逻辑：选择98%即支付98折，折扣2%（公式：折扣比例 = 100 - 选中值）
- SegmentedButtons 样式优化（激活态背景色）
- 底部按钮组重构：新增"恢复原价"按钮，"取消"按钮样式调整
- 选中商品样式优化（borderRadius: 50）

**移动端 (HomeScreen)**:
- 摘要区域样式微调（标签偏移、分隔线高度、字体大小）
- 图标尺寸 18 → 20，按钮内边距优化
- 价格调整/提交按钮文字加大

**移动端 (liquidGlass.ts)**:
- textMuted 颜色微调 (#B7B7BF → #AFAFB6)

**移动端 (useCartStore)**:
- CartItem 新增 stock_quantity 字段

### v1.3.1 (2026-04-23)

**移动端 (ScanScreen)**:
- 扫码产品卡片UI优化：重构布局层次，标题/标签/价格/按钮区域更清晰
- 款号/颜色/尺码标签改为卡片式设计，添加类型标识
- 价格区域添加分隔线，增强视觉层次
- 库存状态改为胶囊徽章样式（绿色/红色）
- 扫到库存为0的商品：直接显示产品卡片，底部显示"返回扫码，无库存"按钮
- 扫到已在购物车的商品：底部显示"返回扫码，已存在购物车"按钮
- 按钮组重构：有库存且不在购物车时显示"加入购物车/加入并返回/取消"三个按钮

### v1.3.0 (2026-04-23)

**后端**:
- 新增 `GET /api/v1/products/summary` 商品统计汇总接口
  - 返回 total_style_count (总款数)、total_piece_count (总件数)
  - 返回 in_stock_style_count (在库款数)、in_stock_piece_count (在库件数)

**移动端 (ProductCard)**:
- 新增复制按钮，支持快速复制商品信息
- 显示供应商信息
- 标签横向滚动展示（包含面料标签）
- 款号字体放大、库存数量样式优化

**移动端 (ProductListScreen)**:
- 新增商品统计汇总卡片（总款数/总件数/在库款数/在库件数）
- 新增商品复制功能，从已有商品快速创建相似商品
- 搜索功能优化（关键词即时生效）
- 分页逻辑修复（使用ref避免闭包问题）
- useFocusEffect 优化，页面聚焦时自动刷新数据

**移动端 (ProductFormScreen)**:
- 新增复制模式，通过 copyFromProductId 从已有商品复制基础信息
- 重构表单数据构建逻辑为独立函数 buildFormFromProduct
- 自动生成新条码和新款号

### v1.2.0 (2026-04-07)

**后端修复**:
- 订单列表 API 新增 `start_date`/`end_date` 日期段筛选参数
- `Order.to_dict()` 返回 `items`/`adjustments` 字段（订单详情接口）
- `OrderDetail.to_dict()` 字段名改为前端期望的 `style_no`/`color`/`size`

**APP 重构**:
- 销售模块合并：HomeScreen 直接作为结算界面（移除独立 CheckoutScreen）
- 购物车持久化：SQLite 自动保存/恢复，关闭应用重进保留上次商品列表
- 扫码增强：库存检查（0 库存不可加入）、重复检测（已存在提示用户）
- 扫码页新增"加入并返回"快捷按钮
- 订单列表：单日期 → 日期段筛选，刷新 → 查询按钮，显示"X 款 Y 件"
- 订单卡片：使用 `item_count` 显示件数（修复显示 0 的问题）
- 移除销售模块右下角 FAB 扫码按钮，改为右上角 Appbar 图标

### v1.1.0 (2026-04-07)

- 新增移动端 APP（React Native + Expo），完整销售收银功能
- 扫码识别、购物车、价格调整、在线/离线订单提交
- 订单列表/详情查询、离线同步机制
- 设置管理（服务器地址、操作员、缓存清理）
- 重写根目录 README.md

### v1.0.0 (2026-03-31)

- 后端 API 框架搭建（Flask + SQL Server）
- Web 管理后台（Vue 3 + Element Plus）
- 商品管理、库存管理、销售订单、数据看板

---

## 许可证

内部使用
