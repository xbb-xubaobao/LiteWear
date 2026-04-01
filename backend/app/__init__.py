"""
服装入库销售管理系统 - Flask 应用工厂
"""
import os
import json
import logging
from datetime import datetime
from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy

from config import config

# 初始化扩展
db = SQLAlchemy()

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)
logger = logging.getLogger(__name__)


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

    # 注册请求日志中间件
    @app.before_request
    def log_request_info():
        """记录请求信息"""
        # 跳过静态文件和健康检查的日志
        if request.path in ['/health', '/favicon.ico']:
            return
        
        # 记录请求信息
        log_data = {
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'method': request.method,
            'url': request.url,
            'path': request.path,
            'remote_addr': request.remote_addr,
        }
        
        # 记录查询参数
        if request.args:
            log_data['query_params'] = dict(request.args)
        
        # 记录请求体（JSON格式）
        if request.is_json:
            try:
                log_data['json_body'] = request.get_json()
            except:
                log_data['json_body'] = '无法解析JSON'
        
        # 记录表单数据
        if request.form:
            log_data['form_data'] = dict(request.form)
        
        # 记录文件上传信息
        if request.files:
            log_data['files'] = list(request.files.keys())
        
        # TODO: 后续可以屏蔽详细日志，只保留关键信息
        logger.info(f"[REQUEST] {json.dumps(log_data, ensure_ascii=False, default=str)}")

    @app.after_request
    def log_response_info(response):
        """记录响应信息"""
        # 跳过静态文件和健康检查的日志
        if request.path in ['/health', '/favicon.ico']:
            return response
        
        # 记录响应信息
        log_data = {
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
            'method': request.method,
            'path': request.path,
            'status_code': response.status_code,
            'content_type': response.content_type,
        }
        
        # 对于JSON响应，记录响应内容
        if response.content_type and 'application/json' in response.content_type:
            try:
                response_data = response.get_json()
                # 限制日志长度，避免过长
                response_str = json.dumps(response_data, ensure_ascii=False, default=str)
                if len(response_str) > 1000:
                    log_data['response'] = response_str[:1000] + '...(截断)'
                else:
                    log_data['response'] = response_data
            except:
                log_data['response'] = '无法解析响应JSON'
        
        # TODO: 后续可以屏蔽详细日志，只保留关键信息
        logger.info(f"[RESPONSE] {json.dumps(log_data, ensure_ascii=False, default=str)}")
        
        return response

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
