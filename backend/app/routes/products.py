"""
商品管理 API 路由
"""
from flask import Blueprint, request, jsonify
from app.services.product_service import ProductService
from app.services.excel_service import ExcelService
from app.services.barcode_service import BarcodeService
from app.utils.response import success_response, error_response

products_bp = Blueprint('products', __name__)


@products_bp.route('/generate-style-no', methods=['GET'])
def generate_style_no():
    """
    生成款号
    GET /api/v1/products/generate-style-no
    """
    try:
        style_no = BarcodeService.generate_style_no()
        return success_response({'style_no': style_no})
    except Exception as e:
        return error_response(f'生成款号失败: {str(e)}')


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
    GET /api/v1/products?page=1&size=20&keyword=xxx&date_from=2025-01-01&date_to=2025-12-31&export_count_min=0&export_count_max=10
    """
    page = request.args.get('page', 1, type=int)
    size = request.args.get('size', 20, type=int)
    keyword = request.args.get('keyword', '')
    date_from = request.args.get('date_from', '')
    date_to = request.args.get('date_to', '')
    export_count_min = request.args.get('export_count_min', type=int)
    export_count_max = request.args.get('export_count_max', type=int)

    # 限制每页数量
    if size > 100:
        size = 100

    success, result = ProductService.get_product_list(
        page, size, keyword, date_from, date_to, export_count_min, export_count_max
    )
    if success:
        return success_response(result)
    else:
        return error_response(result)


@products_bp.route('/summary', methods=['GET'])
def get_product_summary():
    """
    商品汇总统计
    GET /api/v1/products/summary
    """
    success, result = ProductService.get_product_summary()
    if success:
        return success_response(result)
    else:
        return error_response(result)


@products_bp.route('/dashboard-stats', methods=['GET'])
def get_dashboard_stats():
    """
    商品管理页汇总统计（14个指标）
    GET /api/v1/products/dashboard-stats
    """
    success, result = ProductService.get_dashboard_stats()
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


@products_bp.route('/export-selected', methods=['POST'])
def export_selected_products():
    """
    导出选中的商品数据
    POST /api/v1/products/export-selected
    请求参数：product_ids（商品ID列表）
    """
    data = request.get_json()
    if not data:
        return error_response('请求数据不能为空')

    product_ids = data.get('product_ids', [])
    if not product_ids:
        return error_response('请选择要导出的商品')

    try:
        filepath = ExcelService.export_selected_products(product_ids)

        # 更新导出次数
        ProductService.increment_export_count(product_ids)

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
