"""
条码生成服务
"""
from datetime import datetime
from app.models.system_config import SystemConfig
from app.models.product import Product


class BarcodeService:
    """条码生成服务"""

    @staticmethod
    def generate_barcode():
        """
        生成唯一条码编号
        格式: SP20250331001 (前缀 + 日期 + 序号)
        """
        # 获取条码前缀
        prefix = SystemConfig.get_config('barcode_prefix', 'SP')

        # 获取当前日期
        today = datetime.now().strftime('%Y%m%d')

        # 查找今天已有的最大序号
        pattern = f"{prefix}{today}%"
        latest_product = Product.query.filter(
            Product.barcode.like(pattern)
        ).order_by(Product.barcode.desc()).first()

        if latest_product:
            # 提取序号并加1
            latest_barcode = latest_product.barcode
            try:
                sequence = int(latest_barcode[-3:]) + 1
            except ValueError:
                sequence = 1
        else:
            sequence = 1

        # 生成条码：前缀 + 日期 + 3位序号
        barcode = f"{prefix}{today}{sequence:03d}"

        # 确保条码唯一
        while Product.query.filter_by(barcode=barcode).first():
            sequence += 1
            barcode = f"{prefix}{today}{sequence:03d}"

        return barcode

    @staticmethod
    def validate_barcode(barcode):
        """验证条码格式"""
        if not barcode:
            return False, '条码不能为空'

        if len(barcode) > 50:
            return False, '条码长度不能超过50个字符'

        return True, '条码格式正确'

    @staticmethod
    def generate_order_no():
        """
        生成唯一订单号
        格式: XS20250331001 (前缀 + 日期 + 序号)
        """
        from app.models.order import Order

        # 获取订单前缀
        prefix = SystemConfig.get_config('order_prefix', 'XS')

        # 获取当前日期
        today = datetime.now().strftime('%Y%m%d')

        # 查找今天已有的最大序号
        pattern = f"{prefix}{today}%"
        latest_order = Order.query.filter(
            Order.order_no.like(pattern)
        ).order_by(Order.order_no.desc()).first()

        if latest_order:
            # 提取序号并加1
            latest_order_no = latest_order.order_no
            try:
                sequence = int(latest_order_no[-3:]) + 1
            except ValueError:
                sequence = 1
        else:
            sequence = 1

        # 生成订单号：前缀 + 日期 + 3位序号
        order_no = f"{prefix}{today}{sequence:03d}"

        # 确保订单号唯一
        while Order.query.filter_by(order_no=order_no).first():
            sequence += 1
            order_no = f"{prefix}{today}{sequence:03d}"

        return order_no
