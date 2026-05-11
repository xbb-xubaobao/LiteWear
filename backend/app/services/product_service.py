"""
商品服务 - CRUD 业务逻辑
"""
from sqlalchemy import or_, func
from app import db
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.order import Order
from app.models.order_detail import OrderDetail
from app.services.barcode_service import BarcodeService


class ProductService:
    """商品服务"""

    @staticmethod
    def create_product(data):
        """
        创建商品

        Args:
            data: 商品数据字典

        Returns:
            (success, result): 成功返回 (True, product_dict)，失败返回 (False, error_message)
        """
        try:
            # 验证必填字段
            if not data.get('name'):
                return False, '商品名称不能为空'
            
            # 验证款号必填且唯一
            style_no = data.get('style_no', '').strip()
            if not style_no:
                return False, '款号不能为空'
            
            # 检查款号是否已存在
            existing_style = Product.query.filter_by(style_no=style_no, is_active=1).first()
            if existing_style:
                return False, f'款号 {style_no} 已存在'

            # 生成条码
            barcode = data.get('barcode')
            if not barcode:
                barcode = BarcodeService.generate_barcode()
            else:
                # 检查条码是否已存在
                existing = Product.query.filter_by(barcode=barcode).first()
                if existing:
                    return False, f'条码 {barcode} 已存在'

            # 创建商品
            product = Product(
                barcode=barcode,
                name=data['name'],
                style_no=style_no,
                category=data.get('category'),
                size=data.get('size'),
                color=data.get('color'),
                purchase_price=data.get('purchase_price', 0),
                sale_price=data.get('sale_price', 0),
                supplier=data.get('supplier'),
                fabric1=data.get('fabric1'),
                fabric1_ratio=data.get('fabric1_ratio'),
                fabric2=data.get('fabric2'),
                fabric2_ratio=data.get('fabric2_ratio'),
                fabric3=data.get('fabric3'),
                fabric3_ratio=data.get('fabric3_ratio'),
                fabric4=data.get('fabric4'),
                fabric4_ratio=data.get('fabric4_ratio'),
                fabric5=data.get('fabric5'),
                fabric5_ratio=data.get('fabric5_ratio'),
                grade=data.get('grade'),
                origin=data.get('origin'),
                exp1=data.get('exp1'),
                exp2=data.get('exp2'),
                exp3=data.get('exp3'),
                exp4=data.get('exp4'),
                exp5=data.get('exp5'),
                exp6=data.get('exp6'),
            )

            db.session.add(product)
            db.session.flush()  # 获取 product.id

            # 创建库存记录
            inventory = Inventory(
                product_id=product.id,
                stock_quantity=data.get('stock_quantity', 0),
                sold_quantity=0,
            )
            db.session.add(inventory)
            db.session.commit()

            return True, product.to_dict()

        except Exception as e:
            db.session.rollback()
            return False, f'创建商品失败: {str(e)}'

    @staticmethod
    def get_product_list(page=1, size=20, keyword=None, date_from=None, date_to=None, export_count_min=None, export_count_max=None):
        """
        获取商品列表（分页、搜索）

        Args:
            page: 页码
            size: 每页数量
            keyword: 搜索关键词
            date_from: 入库时间起
            date_to: 入库时间止
            export_count_min: 导出次数最小值
            export_count_max: 导出次数最大值

        Returns:
            (success, result): 成功返回 (True, {items, total, page, size})，失败返回 (False, error_message)
        """
        try:
            query = Product.query.filter_by(is_active=1)

            # 关键词搜索
            if keyword:
                search_pattern = f'%{keyword}%'
                query = query.filter(
                    or_(
                        Product.name.like(search_pattern),
                        Product.style_no.like(search_pattern),
                        Product.barcode.like(search_pattern),
                    )
                )

            # 入库时间筛选
            if date_from:
                query = query.filter(Product.created_at >= date_from)
            if date_to:
                query = query.filter(Product.created_at <= date_to)

            # 导出次数筛选
            if export_count_min is not None:
                query = query.filter(Product.export_count >= export_count_min)
            if export_count_max is not None:
                query = query.filter(Product.export_count <= export_count_max)

            # 总数
            total = query.count()

            # 分页
            products = query.order_by(Product.created_at.desc()) \
                .offset((page - 1) * size) \
                .limit(size) \
                .all()

            return True, {
                'items': [p.to_dict() for p in products],
                'total': total,
                'page': page,
                'size': size,
                'pages': (total + size - 1) // size,
            }

        except Exception as e:
            return False, f'获取商品列表失败: {str(e)}'

    @staticmethod
    def get_product_by_barcode(barcode):
        """
        通过条码获取商品详情

        Args:
            barcode: 条码编号

        Returns:
            (success, result): 成功返回 (True, product_dict)，失败返回 (False, error_message)
        """
        try:
            product = Product.query.filter_by(barcode=barcode, is_active=1).first()
            if not product:
                return False, f'条码 {barcode} 对应的商品不存在'

            return True, product.to_dict()

        except Exception as e:
            return False, f'获取商品失败: {str(e)}'

    @staticmethod
    def get_product_by_id(product_id):
        """
        通过ID获取商品详情

        Args:
            product_id: 商品ID

        Returns:
            (success, result): 成功返回 (True, product_dict)，失败返回 (False, error_message)
        """
        try:
            product = Product.query.filter_by(id=product_id, is_active=1).first()
            if not product:
                return False, f'商品ID {product_id} 不存在'

            return True, product.to_dict()

        except Exception as e:
            return False, f'获取商品失败: {str(e)}'

    @staticmethod
    def update_product(product_id, data):
        """
        更新商品信息

        Args:
            product_id: 商品ID
            data: 更新数据

        Returns:
            (success, result): 成功返回 (True, product_dict)，失败返回 (False, error_message)
        """
        try:
            product = Product.query.filter_by(id=product_id, is_active=1).first()
            if not product:
                return False, f'商品ID {product_id} 不存在'

            # 验证款号必填且唯一（如果款号有变化）
            style_no = data.get('style_no', '').strip()
            if not style_no:
                return False, '款号不能为空'
            
            if style_no != product.style_no:
                # 款号有变化，检查是否已存在
                existing_style = Product.query.filter(
                    Product.style_no == style_no,
                    Product.is_active == 1,
                    Product.id != product_id
                ).first()
                if existing_style:
                    return False, f'款号 {style_no} 已存在'

            # 更新字段
            updatable_fields = [
                'name', 'style_no', 'category', 'size', 'color',
                'purchase_price', 'sale_price', 'supplier',
                'fabric1', 'fabric1_ratio', 'fabric2', 'fabric2_ratio',
                'fabric3', 'fabric3_ratio', 'fabric4', 'fabric4_ratio',
                'fabric5', 'fabric5_ratio', 'grade', 'origin',
                'exp1', 'exp2', 'exp3', 'exp4', 'exp5', 'exp6',
            ]

            for field in updatable_fields:
                if field in data:
                    setattr(product, field, data[field])

            db.session.commit()
            return True, product.to_dict()

        except Exception as e:
            db.session.rollback()
            return False, f'更新商品失败: {str(e)}'

    @staticmethod
    def delete_product(product_id):
        """
        删除商品（软删除）

        Args:
            product_id: 商品ID

        Returns:
            (success, result): 成功返回 (True, None)，失败返回 (False, error_message)
        """
        try:
            product = Product.query.filter_by(id=product_id, is_active=1).first()
            if not product:
                return False, f'商品ID {product_id} 不存在'

            product.is_active = 0
            db.session.commit()

            return True, None

        except Exception as e:
            db.session.rollback()
            return False, f'删除商品失败: {str(e)}'

    @staticmethod
    def batch_create_products(products_data):
        """
        批量创建商品

        Args:
            products_data: 商品数据列表

        Returns:
            (success_count, failed_count, errors)
        """
        success_count = 0
        failed_count = 0
        errors = []

        for idx, data in enumerate(products_data):
            success, result = ProductService.create_product(data)
            if success:
                success_count += 1
            else:
                failed_count += 1
                errors.append({
                    'row': idx + 1,
                    'data': data,
                    'error': result,
                })

        return success_count, failed_count, errors

    @staticmethod
    def increment_export_count(product_ids):
        """
        批量增加导出次数

        Args:
            product_ids: 商品ID列表

        Returns:
            (success, count): 成功返回 (True, 更新数量)，失败返回 (False, error_message)
        """
        try:
            if not product_ids:
                return False, '商品ID列表不能为空'

            count = Product.query.filter(
                Product.id.in_(product_ids),
                Product.is_active == 1
            ).update(
                {Product.export_count: Product.export_count + 1},
                synchronize_session=False
            )
            db.session.commit()

            return True, count

        except Exception as e:
            db.session.rollback()
            return False, f'更新导出次数失败: {str(e)}'

    @staticmethod
    def get_product_summary():
        """
        获取商品汇总统计

        Returns:
            (success, result): 成功返回 (True, summary_dict)，失败返回 (False, error_message)
        """
        try:
            total_style_count = db.session.query(
                func.count(func.distinct(Product.style_no))
            ).filter(
                Product.is_active == 1
            ).scalar() or 0

            total_piece_count = db.session.query(
                func.sum(
                    func.coalesce(Inventory.stock_quantity, 0) +
                    func.coalesce(Inventory.sold_quantity, 0)
                )
            ).select_from(Product).outerjoin(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1
            ).scalar() or 0

            in_stock_style_count = db.session.query(
                func.count(func.distinct(Product.style_no))
            ).join(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1,
                Inventory.stock_quantity > 0
            ).scalar() or 0

            in_stock_piece_count = db.session.query(
                func.sum(func.coalesce(Inventory.stock_quantity, 0))
            ).join(
                Product, Product.id == Inventory.product_id
            ).filter(
                Product.is_active == 1
            ).scalar() or 0

            return True, {
                'total_style_count': int(total_style_count),
                'total_piece_count': int(total_piece_count),
                'in_stock_style_count': int(in_stock_style_count),
                'in_stock_piece_count': int(in_stock_piece_count),
            }
        except Exception as e:
            return False, f'获取商品汇总失败: {str(e)}'

    @staticmethod
    def get_dashboard_stats():
        """
        获取商品管理页汇总统计（14个指标）

        Returns:
            (success, result): 成功返回 (True, stats_dict)，失败返回 (False, error_message)
        """
        try:
            # === 商品+库存维度 ===
            stats = db.session.query(
                func.count(func.distinct(Product.style_no)).label('total_style_count'),
                func.sum(
                    func.coalesce(Inventory.stock_quantity, 0) +
                    func.coalesce(Inventory.sold_quantity, 0)
                ).label('total_piece_count'),
                func.sum(func.coalesce(Inventory.stock_quantity, 0)).label('in_stock_piece_count'),
                func.sum(func.coalesce(Inventory.sold_quantity, 0)).label('sold_piece_count'),
                func.sum(
                    func.coalesce(Product.purchase_price, 0) *
                    (func.coalesce(Inventory.stock_quantity, 0) + func.coalesce(Inventory.sold_quantity, 0))
                ).label('total_purchase_amount'),
                func.sum(
                    func.coalesce(Product.sale_price, 0) *
                    (func.coalesce(Inventory.stock_quantity, 0) + func.coalesce(Inventory.sold_quantity, 0))
                ).label('total_sale_amount'),
            ).outerjoin(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1
            ).first()

            total_style_count = int(stats.total_style_count or 0)
            total_piece_count = int(stats.total_piece_count or 0)
            in_stock_piece_count = int(stats.in_stock_piece_count or 0)
            sold_piece_count = int(stats.sold_piece_count or 0)
            total_purchase_amount = float(stats.total_purchase_amount or 0)
            total_sale_amount = float(stats.total_sale_amount or 0)

            in_stock_style_count = db.session.query(
                func.count(func.distinct(Product.style_no))
            ).join(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1,
                Inventory.stock_quantity > 0
            ).scalar() or 0
            in_stock_style_count = int(in_stock_style_count)

            sold_style_count = db.session.query(
                func.count(func.distinct(Product.style_no))
            ).join(
                Inventory, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1,
                Inventory.sold_quantity > 0
            ).scalar() or 0
            sold_style_count = int(sold_style_count)

            total_profit_amount = total_sale_amount - total_purchase_amount
            total_profit_rate = round(
                (total_profit_amount / total_purchase_amount * 100) if total_purchase_amount > 0 else 0, 2
            )

            # === 订单维度 ===
            actual_sold_amount = db.session.query(
                func.sum(func.coalesce(Order.final_amount, 0))
            ).filter(
                Order.order_status != 'cancelled'
            ).scalar() or 0
            actual_sold_amount = float(actual_sold_amount)

            actual_sold_purchase_amount = db.session.query(
                func.sum(
                    func.coalesce(Product.purchase_price, 0) *
                    func.coalesce(OrderDetail.quantity, 0)
                )
            ).join(
                OrderDetail, OrderDetail.product_id == Product.id
            ).join(
                Order, Order.id == OrderDetail.order_id
            ).filter(
                Product.is_active == 1,
                Order.order_status != 'cancelled'
            ).scalar() or 0
            actual_sold_purchase_amount = float(actual_sold_purchase_amount)

            actual_sold_profit = actual_sold_amount - actual_sold_purchase_amount
            actual_sold_profit_rate = round(
                (actual_sold_profit / actual_sold_purchase_amount * 100) if actual_sold_purchase_amount > 0 else 0, 2
            )

            return True, {
                'total_style_count': total_style_count,
                'total_piece_count': total_piece_count,
                'in_stock_style_count': in_stock_style_count,
                'in_stock_piece_count': in_stock_piece_count,
                'sold_style_count': sold_style_count,
                'sold_piece_count': sold_piece_count,
                'total_purchase_amount': round(total_purchase_amount, 2),
                'total_sale_amount': round(total_sale_amount, 2),
                'total_profit_amount': round(total_profit_amount, 2),
                'total_profit_rate': total_profit_rate,
                'actual_sold_amount': round(actual_sold_amount, 2),
                'actual_sold_purchase_amount': round(actual_sold_purchase_amount, 2),
                'actual_sold_profit': round(actual_sold_profit, 2),
                'actual_sold_profit_rate': actual_sold_profit_rate,
            }
        except Exception as e:
            return False, f'获取商品汇总统计失败: {str(e)}'
