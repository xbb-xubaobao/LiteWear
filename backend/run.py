"""
服装入库销售管理系统 - 启动入口
"""
import os
import sys

# 添加当前目录到 Python 路径
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app

app = create_app(os.environ.get('FLASK_ENV', 'development'))

if __name__ == '__main__':
    # 获取配置
    host = os.environ.get('FLASK_HOST', '0.0.0.0')
    port = int(os.environ.get('FLASK_PORT', 16601))

    print(f"=" * 50)
    print(f"服装入库销售管理系统")
    print(f"=" * 50)
    print(f"服务地址: http://{host}:{port}")
    print(f"API 前缀: /api/v1")
    print(f"=" * 50)

    app.run(host=host, port=port, debug=True)
