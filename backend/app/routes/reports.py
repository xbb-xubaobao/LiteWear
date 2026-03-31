"""
数据看板与报表 API 路由
"""
from flask import Blueprint, request
from app.services.report_service import ReportService
from app.utils.response import success_response, error_response

reports_bp = Blueprint('reports', __name__)


@reports_bp.route('/dashboard/summary', methods=['GET'])
def dashboard_summary():
    """
    数据看板统计
    GET /api/v1/reports/dashboard/summary
    """
    success, result = ReportService.get_dashboard_summary()
    if success:
        return success_response(result)
    else:
        return error_response(result)


@reports_bp.route('/sales', methods=['GET'])
def sales_report():
    """
    销售明细报表
    GET /api/v1/reports/sales?start_date=2025-03-01&end_date=2025-03-31&page=1&size=50
    """
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')
    page = request.args.get('page', 1, type=int)
    size = request.args.get('size', 50, type=int)

    if not start_date or not end_date:
        return error_response('请提供开始日期和结束日期')

    success, result = ReportService.get_sales_report(start_date, end_date, page, size)
    if success:
        return success_response(result)
    else:
        return error_response(result)


@reports_bp.route('/inventory', methods=['GET'])
def inventory_report():
    """
    库存盘点报表
    GET /api/v1/reports/inventory
    """
    success, result = ReportService.get_inventory_report()
    if success:
        return success_response(result)
    else:
        return error_response(result)


@reports_bp.route('/financial', methods=['GET'])
def financial_report():
    """
    财务报表
    GET /api/v1/reports/financial?year=2025&month=3
    """
    year = request.args.get('year', type=int)
    month = request.args.get('month', type=int)

    if not year or not month:
        return error_response('请提供年份和月份')

    if month < 1 or month > 12:
        return error_response('月份必须在1-12之间')

    success, result = ReportService.get_financial_report(year, month)
    if success:
        return success_response(result)
    else:
        return error_response(result)
