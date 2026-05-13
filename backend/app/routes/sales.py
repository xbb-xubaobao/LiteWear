"""
销售收银 API 路由
"""
from flask import Blueprint, request
from app.services.order_service import OrderService
from app.utils.response import success_response, error_response

sales_bp = Blueprint('sales', __name__)


@sales_bp.route('/scan', methods=['GET'])
def scan_product():
    """
    扫码识别商品
    GET /api/v1/sales/scan?barcode=xxx
    """
    barcode = request.args.get('barcode', '')
    if not barcode:
        return error_response('条码不能为空')

    success, result = OrderService.scan_product(barcode)
    if success:
        return success_response(result)
    else:
        return error_response(result, code=404)


@sales_bp.route('/orders', methods=['POST'])
def create_order():
    """
    创建销售订单
    POST /api/v1/sales/orders
    请求参数：items（商品列表）, discount_amount（优惠金额）, price_adjustments（单品改价列表）, created_by（操作员）, payment_status（支付状态）, order_status（订单状态）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    items = data.get('items', [])
    discount_amount = data.get('discount_amount', 0)
    created_by = data.get('created_by')
    customer_name = data.get('customer_name')
    express_no = data.get('express_no')
    contact_phone = data.get('contact_phone')
    remarks = data.get('remarks')
    price_adjustments = data.get('price_adjustments', [])
    payment_status = data.get('payment_status')
    order_status = data.get('order_status')

    if not items:
        return error_response('订单明细不能为空')

    success, result = OrderService.create_order(items, discount_amount, created_by, customer_name, express_no, contact_phone, remarks, price_adjustments, payment_status, order_status)
    if success:
        return success_response(result, '订单创建成功')
    else:
        return error_response(result)


@sales_bp.route('/orders', methods=['GET'])
def get_order_list():
    """
    获取订单列表
    GET /api/v1/sales/orders?page=1&size=20&date=2025-03-31&order_no=xxx
    """
    page = request.args.get('page', 1, type=int)
    size = request.args.get('size', 20, type=int)
    date = request.args.get('date', '')
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')
    order_no = request.args.get('order_no', '')

    # 限制每页数量
    if size > 100:
        size = 100

    success, result = OrderService.get_order_list(page, size, date, start_date, end_date, order_no)
    if success:
        return success_response(result)
    else:
        return error_response(result)


@sales_bp.route('/orders/statistics', methods=['GET'])
def get_order_statistics():
    """
    获取订单统计
    GET /api/v1/sales/orders/statistics?start_date=xxx&end_date=xxx&order_no=xxx
    """
    date = request.args.get('date', '')
    start_date = request.args.get('start_date', '')
    end_date = request.args.get('end_date', '')
    order_no = request.args.get('order_no', '')

    success, result = OrderService.get_order_statistics(date, start_date, end_date, order_no)
    if success:
        return success_response(result)
    else:
        return error_response(result)


@sales_bp.route('/orders/<int:order_id>', methods=['GET'])
def get_order_detail(order_id):
    """
    获取订单详情
    GET /api/v1/sales/orders/{order_id}
    """
    success, result = OrderService.get_order_detail(order_id)
    if success:
        return success_response(result)
    else:
        return error_response(result, code=404)


@sales_bp.route('/orders/<int:order_id>/adjust-price', methods=['POST'])
def adjust_order_price(order_id):
    """
    价格调整
    POST /api/v1/sales/orders/{order_id}/adjust-price
    请求参数：adjustment_type（item/order）, adjustment_data
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    adjustment_type = data.get('adjustment_type')
    adjustment_data = data.get('adjustment_data', {})

    if not adjustment_type:
        return error_response('调整类型不能为空')

    success, result = OrderService.adjust_order_price(order_id, adjustment_type, adjustment_data)
    if success:
        return success_response(result, '价格调整成功')
    else:
        return error_response(result)


@sales_bp.route('/sync/orders', methods=['POST'])
def sync_offline_orders():
    """
    上传离线订单
    POST /api/v1/sales/sync/orders
    请求参数：orders（离线订单列表）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    orders = data.get('orders', [])
    if not orders:
        return error_response('订单列表不能为空')

    success_orders, failed_orders = OrderService.upload_offline_orders(orders)

    return success_response({
        'success_orders': success_orders,
        'failed_orders': failed_orders,
        'success_count': len(success_orders),
        'failed_count': len(failed_orders),
    }, f'同步完成：成功 {len(success_orders)} 条，失败 {len(failed_orders)} 条')


@sales_bp.route('/orders/<int:order_id>', methods=['PUT'])
def update_order_info(order_id):
    """
    更新订单信息
    PUT /api/v1/sales/orders/{order_id}
    请求参数：customer_name, contact_phone, express_no, remarks
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    success, result = OrderService.update_order_info(order_id, data)
    if success:
        return success_response(result, '订单信息更新成功')
    else:
        return error_response(result)


@sales_bp.route('/orders/<int:order_id>/details/<int:detail_id>', methods=['DELETE'])
def remove_order_detail(order_id, detail_id):
    """
    删除订单中的单个商品明细
    DELETE /api/v1/sales/orders/{order_id}/details/{detail_id}
    """
    success, result = OrderService.remove_order_detail(order_id, detail_id)
    if success:
        if result.get('order_deleted'):
            return success_response(result, '商品已退款，订单已自动删除')
        else:
            return success_response(result, '商品已退款')
    else:
        return error_response(result)


@sales_bp.route('/orders/<int:order_id>', methods=['DELETE'])
def cancel_order(order_id):
    """
    退单
    DELETE /api/v1/sales/orders/{order_id}
    """
    success, result = OrderService.cancel_order(order_id)
    if success:
        return success_response(result, '订单已退单')
    else:
        return error_response(result)
