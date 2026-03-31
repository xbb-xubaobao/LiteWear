# 服装入库销售管理系统

## 项目简介

一套轻量级服装库存销售管理系统，支持库存管理、条码化销售和基础数据看板。

## 技术栈

### 后端
- **框架**: Flask (Python)
- **数据库**: SQL Server 2019
- **ORM**: SQLAlchemy
- **Excel处理**: openpyxl

### 前端
- **框架**: Vue 3
- **UI组件**: Element Plus
- **构建工具**: Vite
- **图表**: ECharts

## 项目结构

```
X_2603311/
├── backend/                    # 后端项目
│   ├── app/
│   │   ├── models/            # 数据模型
│   │   ├── routes/            # API 路由
│   │   ├── services/          # 业务逻辑
│   │   └── utils/             # 工具函数
│   ├── migrations/            # 数据库脚本
│   ├── config.py              # 配置文件
│   ├── requirements.txt       # Python 依赖
│   ├── run.py                 # 启动入口
│   └── start.bat              # Windows 启动脚本
│
├── frontend/                   # 前端项目
│   ├── src/
│   │   ├── api/               # API 接口
│   │   ├── views/             # 页面组件
│   │   ├── router/            # 路由配置
│   │   ├── App.vue            # 根组件
│   │   └── main.js            # 入口文件
│   ├── package.json           # Node 依赖
│   ├── vite.config.js         # Vite 配置
│   └── start.bat              # Windows 启动脚本
│
├── 服装入库销售管理系统开发规划文档.md
├── 部署指南.md
└── README.md
```

## 快速开始

### 1. 初始化数据库
使用 SQL Server Management Studio 执行 `backend/migrations/init_schema.sql`

### 2. 启动后端
```bash
cd backend
# 双击 start.bat 或命令行执行：
python run.py
```

### 3. 启动前端
```bash
cd frontend
# 双击 start.bat 或命令行执行：
npm install
npm run dev
```

### 4. 访问系统
打开浏览器访问 http://localhost:16701

## 功能模块

### 商品管理
- 商品信息 CRUD
- 条码自动生成
- Excel 批量导入导出
- 条码标签打印数据导出

### 库存管理
- 实时库存查询
- 入库/出库操作
- 库存盘点
- 库存预警

### 销售收银
- 条码扫描识别
- 商品快速添加
- 价格调整（单品/整单）
- 订单生成

### 订单管理
- 订单列表查询
- 订单详情查看
- 价格调整记录

### 数据看板
- 库存统计
- 销售统计
- 毛利分析
- 图表可视化

### 报表中心
- 销售明细报表
- 财务报表
- 库存盘点报表
- 数据导出

## API 文档

详见 [部署指南.md](./部署指南.md)

## 许可证

内部使用
