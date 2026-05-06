# MOBILE-APP - React Native 移动端

## OVERVIEW

React Native (Expo SDK 54) 移动端 APP，支持扫码销售、离线订单、数据同步等功能。

## STRUCTURE

```
mobile-app/
├── App.tsx                    # 应用入口（Provider 层级）
├── app.json                   # Expo 配置
├── src/
│   ├── api/                   # API 接口层（Axios）
│   ├── components/            # 可复用组件
│   ├── config/                # 应用配置（AsyncStorage）
│   ├── db/                    # 本地数据库（SQLite）
│   ├── hooks/                 # 自定义 Hooks
│   ├── navigation/            # 导航配置
│   ├── screens/               # 页面组件
│   ├── sync/                  # 离线同步引擎
│   ├── theme/                 # 主题配置
│   ├── types/                 # TypeScript 类型定义
│   └── utils/                 # 工具函数
├── android/                   # Android 原生配置
├── assets/                    # 静态资源
├── package.json
├── tsconfig.json
└── start.bat                  # Windows 启动脚本
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| 新增页面 | `src/screens/` | 按模块组织（sales/orders/settings） |
| 可复用组件 | `src/components/` | CartItemCard、PriceAdjustModal 等 |
| API 接口 | `src/api/` | Axios 封装，拦截器统一处理 |
| 购物车状态 | `src/hooks/useCartStore.ts` | Zustand 状态管理 |
| 离线同步 | `src/sync/` | SQLite + 网络同步引擎 |
| 导航结构 | `src/navigation/AppNavigator.tsx` | Tab + Stack 导航 |
| 类型定义 | `src/types/` | product.ts、order.ts、api.ts |

## CONVENTIONS

- **语言**: TypeScript strict 模式
- **组件风格**: 函数式 + Hooks
- **状态管理**: Zustand（购物车）
- **UI 框架**: react-native-paper (Material Design 3)
- **导航**: @react-navigation 7（Tab + Stack）
- **离线存储**: expo-sqlite 16
- **网络监听**: @react-native-community/netinfo
- **扫码**: expo-camera 17

## ANTI-PATTERNS

- **冗余文件**: 同时存在 App.tsx 和 App.js（应删除 App.js）

## UNIQUE STYLES

- **价格调整**: 单品改价 + 整单折扣（百分比/固定金额）
- **条码扫描**: expo-camera 自动识别，支持手动输入

## COMMANDS

```bash
# 安装依赖
npm install

# 启动开发服务器
npx expo start  # 或 start.bat

# Android 运行
npm run android

# iOS 运行
npm run ios

# Web 预览
npm run web
```

## NOTES

- Expo SDK 版本: 54
- React Native 版本: 0.81.5
- TypeScript 版本: 5.9
- 默认 API: `http://172.16.1.166:16601`
- 条码格式: `SP` + YYYYMMDD + 序号
