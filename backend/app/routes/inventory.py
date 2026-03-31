"""
库存管理 API 路由
"""
from flask import Blueprint, request
from app.services.inventory_service import InventoryService
from app.utils.response import success_response, error_response

inventory_bp = Blueprint('inventory', __name__)


@inventory_bp.route('', methods=['GET'])
def get_inventory():
    """
    查询库存
    GET /api/v1/inventory?product_id=xxx
    """
    product_id = request.args.get('product_id', type=int)
    if not product_id:
        return error_response('商品ID不能为空')

    success, result = InventoryService.get_inventory(product_id)
    if success:
        return success_response(result)
    else:
        return error_response(result, code=404)


@inventory_bp.route('/barcode/<barcode>', methods=['GET'])
def get_inventory_by_barcode(barcode):
    """
    通过条码查询库存
    GET /api/v1/inventory/barcode/{barcode}
    """
    success, result = InventoryService.get_inventory_by_barcode(barcode)
    if success:
        return success_response(result)
    else:
        return error_response(result, code=404)


@inventory_bp.route('/update', methods=['POST'])
def update_inventory():
    """
    更新库存
    POST /api/v1/inventory/update
    请求参数：product_id, quantity（正数）, type（in 入库/out 出库）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    product_id = data.get('product_id')
    quantity = data.get('quantity')
    update_type = data.get('type', 'in')  # 默认为入库

    if not product_id:
        return error_response('商品ID不能为空')
    if not quantity:
        return error_response('数量不能为空')

    success, result = InventoryService.update_inventory(product_id, quantity, update_type)
    if success:
        return success_response(result, '库存更新成功')
    else:
        return error_response(result)


@inventory_bp.route('/adjust', methods=['POST'])
def adjust_inventory():
    """
    调整库存（直接设置数量）
    POST /api/v1/inventory/adjust
    请求参数：product_id, stock_quantity, sold_quantity（可选）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    product_id = data.get('product_id')
    stock_quantity = data.get('stock_quantity')
    sold_quantity = data.get('sold_quantity')

    if not product_id:
        return error_response('商品ID不能为空')
    if stock_quantity is None:
        return error_response('在库数量不能为空')

    success, result = InventoryService.adjust_inventory(product_id, stock_quantity, sold_quantity)
    if success:
        return success_response(result, '库存调整成功')
    else:
        return error_response(result)


@inventory_bp.route('/check', methods=['GET'])
def inventory_check():
    """
    库存盘点列表
    GET /api/v1/inventory/check?keyword=xxx
    """
    keyword = request.args.get('keyword', '')

    success, result = InventoryService.get_inventory_check_list(keyword)
    if success:
        return success_response(result)
    else:
        return error_response(result)
