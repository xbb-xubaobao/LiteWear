"""
系统配置 API 路由
"""
from flask import Blueprint, request
from app.models.system_config import SystemConfig
from app.utils.response import success_response, error_response

configs_bp = Blueprint('configs', __name__)


@configs_bp.route('', methods=['GET'])
def get_config():
    """
    获取系统配置
    GET /api/v1/configs?key=server_url
    """
    key = request.args.get('key', '')

    if key:
        # 获取单个配置
        value = SystemConfig.get_config(key)
        if value is not None:
            return success_response({'key': key, 'value': value})
        else:
            return error_response(f'配置项 {key} 不存在', code=404)
    else:
        # 获取所有配置
        configs = SystemConfig.query.all()
        items = [config.to_dict() for config in configs]
        return success_response(items)


@configs_bp.route('', methods=['PUT'])
def update_config():
    """
    更新系统配置
    PUT /api/v1/configs
    请求参数：config_key, config_value, description（可选）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    config_key = data.get('config_key')
    config_value = data.get('config_value')
    description = data.get('description')

    if not config_key:
        return error_response('配置项键不能为空')
    if config_value is None:
        return error_response('配置项值不能为空')

    try:
        config = SystemConfig.set_config(config_key, config_value, description)
        return success_response(config.to_dict(), '配置更新成功')
    except Exception as e:
        return error_response(f'更新配置失败: {str(e)}')


@configs_bp.route('/batch', methods=['PUT'])
def batch_update_config():
    """
    批量更新系统配置
    PUT /api/v1/configs/batch
    请求参数：configs（配置列表）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    configs = data.get('configs', [])
    if not configs:
        return error_response('配置列表不能为空')

    results = []
    errors = []

    for item in configs:
        config_key = item.get('config_key')
        config_value = item.get('config_value')
        description = item.get('description')

        if not config_key or config_value is None:
            errors.append({
                'config_key': config_key,
                'error': '配置项键或值不能为空',
            })
            continue

        try:
            config = SystemConfig.set_config(config_key, config_value, description)
            results.append(config.to_dict())
        except Exception as e:
            errors.append({
                'config_key': config_key,
                'error': str(e),
            })

    return success_response({
        'success': results,
        'errors': errors,
    }, f'批量更新完成：成功 {len(results)} 条，失败 {len(errors)} 条')
