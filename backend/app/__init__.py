"""
服装入库销售管理系统 - Flask 应用工厂
"""
import os
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy

from config import config

# 初始化扩展
db = SQLAlchemy()


def create_app(config_name=None):
    """应用工厂函数"""
    if config_name is None:
        config_name = os.environ.get('FLASK_ENV', 'default')

    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # 确保上传和导出目录存在
    os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
    os.makedirs(app.config['EXPORT_FOLDER'], exist_ok=True)

    # 初始化扩展
    db.init_app(app)
    CORS(app)

    # 注册蓝图
    from app.routes.products import products_bp
    from app.routes.inventory import inventory_bp
    from app.routes.sales import sales_bp
    from app.routes.reports import reports_bp
    from app.routes.configs import configs_bp

    app.register_blueprint(products_bp, url_prefix=app.config['API_PREFIX'] + '/products')
    app.register_blueprint(inventory_bp, url_prefix=app.config['API_PREFIX'] + '/inventory')
    app.register_blueprint(sales_bp, url_prefix=app.config['API_PREFIX'] + '/sales')
    app.register_blueprint(reports_bp, url_prefix=app.config['API_PREFIX'] + '/reports')
    app.register_blueprint(configs_bp, url_prefix=app.config['API_PREFIX'] + '/configs')

    # 健康检查
    @app.route('/health')
    def health_check():
        return {'status': 'ok', 'message': '服装入库销售管理系统运行正常'}

    return app
