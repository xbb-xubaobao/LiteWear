"""
库存服务 - 库存管理业务逻辑
"""
from datetime import datetime
from app import db
from app.models.inventory import Inventory
from app.models.product import Product


class InventoryService:
    """库存服务"""

    @staticmethod
    def get_inventory(product_id):
        """
        获取商品库存

        Args:
            product_id: 商品ID

        Returns:
            (success, result): 成功返回 (True, inventory_dict)，失败返回 (False, error_message)
        """
        try:
            inventory = Inventory.query.filter_by(product_id=product_id).first()
            if not inventory:
                return False, f'商品ID {product_id} 的库存记录不存在'

            return True, inventory.to_dict()

        except Exception as e:
            return False, f'获取库存失败: {str(e)}'

    @staticmethod
    def get_inventory_by_barcode(barcode):
        """
        通过条码获取商品库存

        Args:
            barcode: 条码编号

        Returns:
            (success, result): 成功返回 (True, inventory_dict)，失败返回 (False, error_message)
        """
        try:
            product = Product.query.filter_by(barcode=barcode, is_active=1).first()
            if not product:
                return False, f'条码 {barcode} 对应的商品不存在'

            inventory = Inventory.query.filter_by(product_id=product.id).first()
            if not inventory:
                return False, f'商品 {barcode} 的库存记录不存在'

            return True, inventory.to_dict()

        except Exception as e:
            return False, f'获取库存失败: {str(e)}'

    @staticmethod
    def update_inventory(product_id, quantity, update_type='in'):
        """
        更新库存

        Args:
            product_id: 商品ID
            quantity: 数量（正数）
            update_type: 更新类型 ('in' 入库, 'out' 出库)

        Returns:
            (success, result): 成功返回 (True, inventory_dict)，失败返回 (False, error_message)
        """
        try:
            if quantity <= 0:
                return False, '数量必须大于0'

            inventory = Inventory.query.filter_by(product_id=product_id).first()
            if not inventory:
                return False, f'商品ID {product_id} 的库存记录不存在'

            if update_type == 'in':
                # 入库：增加在库数量
                inventory.stock_quantity += quantity
            elif update_type == 'out':
                # 出库：减少在库数量，增加已售数量
                if inventory.stock_quantity < quantity:
                    return False, f'库存不足，当前库存: {inventory.stock_quantity}，需要: {quantity}'
                inventory.stock_quantity -= quantity
                inventory.sold_quantity += quantity
            else:
                return False, f'不支持的更新类型: {update_type}'

            inventory.last_updated = datetime.now()
            db.session.commit()

            return True, inventory.to_dict()

        except Exception as e:
            db.session.rollback()
            return False, f'更新库存失败: {str(e)}'

    @staticmethod
    def adjust_inventory(product_id, new_stock_quantity, new_sold_quantity=None):
        """
        调整库存（直接设置数量）

        Args:
            product_id: 商品ID
            new_stock_quantity: 新的在库数量
            new_sold_quantity: 新的已售数量（可选）

        Returns:
            (success, result): 成功返回 (True, inventory_dict)，失败返回 (False, error_message)
        """
        try:
            if new_stock_quantity < 0:
                return False, '在库数量不能为负数'

            inventory = Inventory.query.filter_by(product_id=product_id).first()
            if not inventory:
                return False, f'商品ID {product_id} 的库存记录不存在'

            inventory.stock_quantity = new_stock_quantity
            if new_sold_quantity is not None:
                if new_sold_quantity < 0:
                    return False, '已售数量不能为负数'
                inventory.sold_quantity = new_sold_quantity

            inventory.last_updated = datetime.now()
            db.session.commit()

            return True, inventory.to_dict()

        except Exception as e:
            db.session.rollback()
            return False, f'调整库存失败: {str(e)}'

    @staticmethod
    def get_inventory_check_list(keyword=None):
        """
        获取库存盘点列表

        Args:
            keyword: 搜索关键词

        Returns:
            (success, result): 成功返回 (True, list)，失败返回 (False, error_message)
        """
        try:
            query = db.session.query(
                Inventory, Product
            ).join(
                Product, Inventory.product_id == Product.id
            ).filter(
                Product.is_active == 1
            )

            # 关键词搜索
            if keyword:
                search_pattern = f'%{keyword}%'
                query = query.filter(
                    db.or_(
                        Product.name.like(search_pattern),
                        Product.style_no.like(search_pattern),
                        Product.barcode.like(search_pattern),
                    )
                )

            results = query.all()

            items = []
            for inventory, product in results:
                item = inventory.to_dict()
                item['product_name'] = product.name
                item['product_barcode'] = product.barcode
                item['product_style_no'] = product.style_no
                item['product_color'] = product.color
                item['product_size'] = product.size
                item['purchase_price'] = float(product.purchase_price) if product.purchase_price else 0
                item['sale_price'] = float(product.sale_price) if product.sale_price else 0
                items.append(item)

            return True, items

        except Exception as e:
            return False, f'获取库存盘点列表失败: {str(e)}'
