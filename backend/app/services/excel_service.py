"""
Excel 服务 - 导入导出功能
"""
import os
from datetime import datetime
from flask import current_app, send_file
from openpyxl import Workbook, load_workbook
from app import db
from app.models.product import Product
from app.services.product_service import ProductService


class ExcelService:
    """Excel 服务"""

    # Excel 列映射
    COLUMN_MAPPING = {
        '条码': 'barcode',
        '商品名称': 'name',
        '款号': 'style_no',
        '类别': 'category',
        '尺码': 'size',
        '颜色': 'color',
        '进货价': 'purchase_price',
        '销售价': 'sale_price',
        '供应商': 'supplier',
        '面料1': 'fabric1',
        '面料1比例': 'fabric1_ratio',
        '面料2': 'fabric2',
        '面料2比例': 'fabric2_ratio',
        '面料3': 'fabric3',
        '面料3比例': 'fabric3_ratio',
        '面料4': 'fabric4',
        '面料4比例': 'fabric4_ratio',
        '面料5': 'fabric5',
        '面料5比例': 'fabric5_ratio',
        '等级': 'grade',
        '产地': 'origin',
    }

    # 导出列（完整商品数据）
    EXPORT_COLUMNS = [
        '条码', '商品名称', '款号', '类别', '尺码', '颜色',
        '进货价', '销售价', '供应商',
        '面料1', '面料1比例', '面料2', '面料2比例', '面料3', '面料3比例',
        '面料4', '面料4比例', '面料5', '面料5比例',
        '等级', '产地',
    ]

    @staticmethod
    def import_products(file):
        """
        从 Excel 文件导入商品

        Args:
            file: 文件对象

        Returns:
            (success_count, failed_count, errors)
        """
        try:
            # 保存上传文件
            filename = f"import_{datetime.now().strftime('%Y%m%d%H%M%S')}.xlsx"
            filepath = os.path.join(current_app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)

            # 读取 Excel
            wb = load_workbook(filepath)
            ws = wb.active

            # 解析表头
            headers = []
            for cell in ws[1]:
                headers.append(cell.value)

            # 验证必填列
            if '商品名称' not in headers:
                return 0, 0, [{'error': 'Excel 文件必须包含"商品名称"列'}]

            # 解析数据
            products_data = []
            errors = []

            for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
                if not any(row):  # 跳过空行
                    continue

                product_data = {}
                for col_idx, cell_value in enumerate(row):
                    if col_idx < len(headers):
                        header = headers[col_idx]
                        if header in ExcelService.COLUMN_MAPPING:
                            field_name = ExcelService.COLUMN_MAPPING[header]
                            product_data[field_name] = cell_value

                # 验证必填字段
                if not product_data.get('name'):
                    errors.append({
                        'row': row_idx,
                        'data': product_data,
                        'error': '商品名称不能为空',
                    })
                    continue

                # 类型转换
                if 'purchase_price' in product_data:
                    try:
                        product_data['purchase_price'] = float(product_data['purchase_price'] or 0)
                    except (ValueError, TypeError):
                        product_data['purchase_price'] = 0

                if 'sale_price' in product_data:
                    try:
                        product_data['sale_price'] = float(product_data['sale_price'] or 0)
                    except (ValueError, TypeError):
                        product_data['sale_price'] = 0

                products_data.append(product_data)

            # 批量创建
            success_count, failed_count, batch_errors = ProductService.batch_create_products(products_data)

            # 合并错误
            for err in batch_errors:
                errors.append(err)

            # 清理临时文件
            if os.path.exists(filepath):
                os.remove(filepath)

            return success_count, failed_count, errors

        except Exception as e:
            return 0, 0, [{'error': f'导入失败: {str(e)}'}]

    @staticmethod
    def export_products_for_label():
        """
        导出商品数据（标签打印用）

        Returns:
            Excel 文件路径
        """
        try:
            # 创建工作簿
            wb = Workbook()
            ws = wb.active
            ws.title = '商品数据'

            # 写入表头
            for col_idx, header in enumerate(ExcelService.EXPORT_COLUMNS, start=1):
                cell = ws.cell(row=1, column=col_idx, value=header)
                cell.font = cell.font.copy(bold=True)

            # 查询商品
            products = Product.query.filter_by(is_active=1).order_by(Product.id).all()

            # 写入数据
            for row_idx, product in enumerate(products, start=2):
                ws.cell(row=row_idx, column=1, value=product.barcode)
                ws.cell(row=row_idx, column=2, value=product.name)
                ws.cell(row=row_idx, column=3, value=product.style_no)
                ws.cell(row=row_idx, column=4, value=product.category)
                ws.cell(row=row_idx, column=5, value=product.size)
                ws.cell(row=row_idx, column=6, value=product.color)
                ws.cell(row=row_idx, column=7, value=float(product.purchase_price) if product.purchase_price else 0)
                ws.cell(row=row_idx, column=8, value=float(product.sale_price) if product.sale_price else 0)
                ws.cell(row=row_idx, column=9, value=product.supplier)
                ws.cell(row=row_idx, column=10, value=product.fabric1)
                ws.cell(row=row_idx, column=11, value=product.fabric1_ratio)
                ws.cell(row=row_idx, column=12, value=product.fabric2)
                ws.cell(row=row_idx, column=13, value=product.fabric2_ratio)
                ws.cell(row=row_idx, column=14, value=product.fabric3)
                ws.cell(row=row_idx, column=15, value=product.fabric3_ratio)
                ws.cell(row=row_idx, column=16, value=product.fabric4)
                ws.cell(row=row_idx, column=17, value=product.fabric4_ratio)
                ws.cell(row=row_idx, column=18, value=product.fabric5)
                ws.cell(row=row_idx, column=19, value=product.fabric5_ratio)
                ws.cell(row=row_idx, column=20, value=product.grade)
                ws.cell(row=row_idx, column=21, value=product.origin)

            # 调整列宽
            for col in ws.columns:
                max_length = 0
                column = col[0].column_letter
                for cell in col:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = min(max_length + 2, 30)
                ws.column_dimensions[column].width = adjusted_width

            # 保存文件
            filename = f"商品数据_{datetime.now().strftime('%Y%m%d%H%M%S')}.xlsx"
            filepath = os.path.join(current_app.config['EXPORT_FOLDER'], filename)
            wb.save(filepath)

            return filepath

        except Exception as e:
            raise Exception(f'导出失败: {str(e)}')

    @staticmethod
    def export_selected_products(product_ids):
        """
        导出选中的商品数据

        Args:
            product_ids: 商品ID列表

        Returns:
            Excel 文件路径
        """
        try:
            # 创建工作簿
            wb = Workbook()
            ws = wb.active
            ws.title = '商品数据'

            # 写入表头
            for col_idx, header in enumerate(ExcelService.EXPORT_COLUMNS, start=1):
                cell = ws.cell(row=1, column=col_idx, value=header)
                cell.font = cell.font.copy(bold=True)

            # 查询选中的商品
            products = Product.query.filter(
                Product.id.in_(product_ids),
                Product.is_active == 1
            ).order_by(Product.id).all()

            # 写入数据
            for row_idx, product in enumerate(products, start=2):
                ws.cell(row=row_idx, column=1, value=product.barcode)
                ws.cell(row=row_idx, column=2, value=product.name)
                ws.cell(row=row_idx, column=3, value=product.style_no)
                ws.cell(row=row_idx, column=4, value=product.category)
                ws.cell(row=row_idx, column=5, value=product.size)
                ws.cell(row=row_idx, column=6, value=product.color)
                ws.cell(row=row_idx, column=7, value=float(product.purchase_price) if product.purchase_price else 0)
                ws.cell(row=row_idx, column=8, value=float(product.sale_price) if product.sale_price else 0)
                ws.cell(row=row_idx, column=9, value=product.supplier)
                ws.cell(row=row_idx, column=10, value=product.fabric1)
                ws.cell(row=row_idx, column=11, value=product.fabric1_ratio)
                ws.cell(row=row_idx, column=12, value=product.fabric2)
                ws.cell(row=row_idx, column=13, value=product.fabric2_ratio)
                ws.cell(row=row_idx, column=14, value=product.fabric3)
                ws.cell(row=row_idx, column=15, value=product.fabric3_ratio)
                ws.cell(row=row_idx, column=16, value=product.fabric4)
                ws.cell(row=row_idx, column=17, value=product.fabric4_ratio)
                ws.cell(row=row_idx, column=18, value=product.fabric5)
                ws.cell(row=row_idx, column=19, value=product.fabric5_ratio)
                ws.cell(row=row_idx, column=20, value=product.grade)
                ws.cell(row=row_idx, column=21, value=product.origin)

            # 调整列宽
            for col in ws.columns:
                max_length = 0
                column = col[0].column_letter
                for cell in col:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = min(max_length + 2, 30)
                ws.column_dimensions[column].width = adjusted_width

            # 保存文件
            filename = f"商品数据_{datetime.now().strftime('%Y%m%d%H%M%S')}.xlsx"
            filepath = os.path.join(current_app.config['EXPORT_FOLDER'], filename)
            wb.save(filepath)

            return filepath

        except Exception as e:
            raise Exception(f'导出失败: {str(e)}')

    @staticmethod
    def export_inventory_check():
        """
        导出库存盘点数据

        Returns:
            Excel 文件路径
        """
        try:
            # 创建工作簿
            wb = Workbook()
            ws = wb.active
            ws.title = '库存盘点'

            # 表头
            headers = ['条码', '商品名称', '款号', '颜色', '尺码', '在库数量', '已售数量', '总数量']
            for col_idx, header in enumerate(headers, start=1):
                cell = ws.cell(row=1, column=col_idx, value=header)
                cell.font = cell.font.copy(bold=True)

            # 查询库存
            from app.models.inventory import Inventory
            results = db.session.query(Inventory, Product).join(
                Product, Inventory.product_id == Product.id
            ).filter(Product.is_active == 1).all()

            # 写入数据
            for row_idx, (inventory, product) in enumerate(results, start=2):
                ws.cell(row=row_idx, column=1, value=product.barcode)
                ws.cell(row=row_idx, column=2, value=product.name)
                ws.cell(row=row_idx, column=3, value=product.style_no)
                ws.cell(row=row_idx, column=4, value=product.color)
                ws.cell(row=row_idx, column=5, value=product.size)
                ws.cell(row=row_idx, column=6, value=inventory.stock_quantity)
                ws.cell(row=row_idx, column=7, value=inventory.sold_quantity)
                ws.cell(row=row_idx, column=8, value=inventory.stock_quantity + inventory.sold_quantity)

            # 保存文件
            filename = f"库存盘点_{datetime.now().strftime('%Y%m%d%H%M%S')}.xlsx"
            filepath = os.path.join(current_app.config['EXPORT_FOLDER'], filename)
            wb.save(filepath)

            return filepath

        except Exception as e:
            raise Exception(f'导出失败: {str(e)}')
