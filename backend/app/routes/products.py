"""
商品管理 API 路由
"""
from flask import Blueprint, request, jsonify
from app.services.product_service import ProductService
from app.services.excel_service import ExcelService
from app.utils.response import success_response, error_response

products_bp = Blueprint('products', __name__)


@products_bp.route('', methods=['POST'])
def create_product():
    """
    新增商品
    POST /api/v1/products
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    success, result = ProductService.create_product(data)
    if success:
        return success_response(result, '商品创建成功')
    else:
        return error_response(result)


@products_bp.route('', methods=['GET'])
def get_product_list():
    """
    查询商品列表
    GET /api/v1/products?page=1&size=20&keyword=xxx
    """
    page = request.args.get('page', 1, type=int)
    size = request.args.get('size', 20, type=int)
    keyword = request.args.get('keyword', '')

    # 限制每页数量
    if size > 100:
        size = 100

    success, result = ProductService.get_product_list(page, size, keyword)
    if success:
        return success_response(result)
    else:
        return error_response(result)


@products_bp.route('/<barcode>', methods=['GET'])
def get_product_by_barcode(barcode):
    """
    通过条码查询商品详情
    GET /api/v1/products/{barcode}
    """
    success, result = ProductService.get_product_by_barcode(barcode)
    if success:
        return success_response(result)
    else:
        return error_response(result, code=404)


@products_bp.route('/id/<int:product_id>', methods=['GET'])
def get_product_by_id(product_id):
    """
    通过ID查询商品详情
    GET /api/v1/products/id/{id}
    """
    success, result = ProductService.get_product_by_id(product_id)
    if success:
        return success_response(result)
    else:
        return error_response(result, code=404)


@products_bp.route('/<int:product_id>', methods=['PUT'])
def update_product(product_id):
    """
    更新商品信息
    PUT /api/v1/products/{id}
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    success, result = ProductService.update_product(product_id, data)
    if success:
        return success_response(result, '商品更新成功')
    else:
        return error_response(result)


@products_bp.route('/<int:product_id>', methods=['DELETE'])
def delete_product(product_id):
    """
    删除商品（软删除）
    DELETE /api/v1/products/{id}
    """
    success, result = ProductService.delete_product(product_id)
    if success:
        return success_response(None, '商品删除成功')
    else:
        return error_response(result)


@products_bp.route('/import', methods=['POST'])
def import_products():
    """
    批量导入商品
    POST /api/v1/products/import
    """
    if 'file' not in request.files:
        return error_response('请选择要上传的文件')

    file = request.files['file']
    if not file.filename:
        return error_response('文件名不能为空')

    if not file.filename.endswith(('.xlsx', '.xls')):
        return error_response('只支持 Excel 文件（.xlsx 或 .xls）')

    success_count, failed_count, errors = ExcelService.import_products(file)

    return success_response({
        'success_count': success_count,
        'failed_count': failed_count,
        'errors': errors,
    }, f'导入完成：成功 {success_count} 条，失败 {failed_count} 条')


@products_bp.route('/export', methods=['GET'])
def export_products():
    """
    导出商品数据（标签打印用）
    GET /api/v1/products/export?type=label
    """
    export_type = request.args.get('type', 'label')

    try:
        if export_type == 'label':
            filepath = ExcelService.export_products_for_label()
        elif export_type == 'inventory':
            filepath = ExcelService.export_inventory_check()
        else:
            return error_response(f'不支持的导出类型: {export_type}')

        # 返回文件
        from flask import send_file
        return send_file(
            filepath,
            as_attachment=True,
            download_name=filepath.split('/')[-1],
            mimetype='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )

    except Exception as e:
        return error_response(f'导出失败: {str(e)}')
