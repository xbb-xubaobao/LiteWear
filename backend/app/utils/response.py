"""
统一 API 响应格式工具
"""
from flask import jsonify


def make_response(code=200, message='success', data=None):
    """
    创建统一格式的 API 响应

    Args:
        code: 响应状态码
        message: 响应消息
        data: 响应数据

    Returns:
        Flask Response 对象
    """
    response = {
        'code': code,
        'message': message,
        'data': data if data is not None else {}
    }
    return jsonify(response), code


def success_response(data=None, message='success'):
    """成功响应"""
    return make_response(200, message, data)


def error_response(message='error', code=400, data=None):
    """错误响应"""
    return make_response(code, message, data)


def not_found_response(message='资源不存在'):
    """404 响应"""
    return make_response(404, message, None)


def server_error_response(message='服务器内部错误'):
    """500 响应"""
    return make_response(500, message, None)
