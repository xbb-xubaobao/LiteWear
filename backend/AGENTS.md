# BACKEND - Flask API 服务

## OVERVIEW

Python Flask 后端 API，提供商品管理、库存管理、销售订单、报表统计等 RESTful 接口。

## STRUCTURE

```
backend/
├── app/
│   ├── models/        # SQLAlchemy ORM 模型
│   ├── routes/        # API 路由（/api/v1/*）
│   ├── services/      # 业务逻辑层
│   └── utils/         # 工具函数（条码、Excel、响应）
├── migrations/        # 数据库初始化脚本
├── exports/           # 导出的 Excel 文件
├── uploads/           # 上传的 Excel 文件
├── config.py          # 配置（数据库连接、端口）
├── requirements.txt   # Python 依赖
├── run.py             # 启动入口
└── start.bat          # Windows 启动脚本
```

## WHERE TO LOOK

| Task | Location | Notes |
|------|----------|-------|
| 新增 API 端点 | `app/routes/` | 按模块组织，统一 `/api/v1` 前缀 |
| 业务逻辑实现 | `app/services/` | 服务函数接收已校验参数 |
| 数据模型定义 | `app/models/` | 继承 `db.Model`，使用 `is_active` 软删除 |
| 条码生成 | `app/services/barcode_service.py` | `SP` + YYYYMMDD + 3位序号 |
| Excel 处理 | `app/services/excel_service.py` | 使用 openpyxl |
| 数据库迁移 | `migrations/` | SQL Server 初始化脚本 |

## CONVENTIONS

- **错误处理**: 统一错误响应格式
- **文件上传**: `request.files`
- **事务管理**: `db.session.commit()` / `db.session.rollback()`

## ANTI-PATTERNS

- **无类型提示**: Python 代码缺少类型注解
- **无日志配置**: 使用 print 而非 logging 模块

## COMMANDS

```bash
# 安装依赖
pip install -r requirements.txt

# 启动服务
python run.py  # 或 start.bat

# 健康检查
curl http://localhost:16601/health
```

## NOTES

- 数据库: SQL Server 2019，连接 `172.16.1.166:22626`
- 端口: 16601
- Python 版本: 3.9+
- 依赖管理: requirements.txt（非 pyproject.toml）
