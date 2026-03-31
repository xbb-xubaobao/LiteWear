"""
报表服务 - 数据统计和报表生成
"""
from datetime import datetime, timedelta
from sqlalchemy import func, extract
from app import db
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.order import Order
from app.models.order_detail import OrderDetail


class ReportService:
    """报表服务"""

    @staticmethod
    def get_dashboard_summary():
        """
        获取数据看板统计

        Returns:
            (success, result): 成功返回 (True, summary_dict)，失败返回 (False, error_message)
        """
        try:
            # 库存总量
            total_stock = db.session.query(func.sum(Inventory.stock_quantity)).scalar() or 0
            total_sold = db.session.query(func.sum(Inventory.sold_quantity)).scalar() or 0

            # 商品总数
            total_products = Product.query.filter_by(is_active=1).count()

            # 今日统计
            today = datetime.now().date()
            today_start = datetime.combine(today, datetime.min.time())
            today_end = datetime.combine(today, datetime.max.time())

            today_orders = Order.query.filter(
                Order.created_at >= today_start,
                Order.created_at <= today_end,
                Order.payment_status == '已确认'
            ).all()

            today_sales = sum(float(order.final_amount) for order in today_orders)
            today_order_count = len(today_orders)

            # 本月统计
            month_start = datetime(today.year, today.month, 1)
            month_orders = Order.query.filter(
                Order.created_at >= month_start,
                Order.payment_status == '已确认'
            ).all()

            month_sales = sum(float(order.final_amount) for order in month_orders)
            month_order_count = len(month_orders)

            # 计算毛利率
            month_cost = 0
            for order in month_orders:
                for detail in order.order_details:
                    product = Product.query.filter_by(id=detail.product_id).first()
                    if product:
                        month_cost += float(product.purchase_price) * detail.quantity

            month_profit = month_sales - month_cost
            profit_rate = (month_profit / month_sales * 100) if month_sales > 0 else 0

            return True, {
                'inventory': {
                    'total_stock': total_stock,
                    'total_sold': total_sold,
                    'total_products': total_products,
                },
                'today': {
                    'sales': today_sales,
                    'order_count': today_order_count,
                },
                'month': {
                    'sales': month_sales,
                    'order_count': month_order_count,
                    'cost': month_cost,
                    'profit': month_profit,
                    'profit_rate': round(profit_rate, 2),
                },
            }

        except Exception as e:
            return False, f'获取看板统计失败: {str(e)}'

    @staticmethod
    def get_sales_report(start_date, end_date, page=1, size=50):
        """
        获取销售明细报表

        Args:
            start_date: 开始日期
            end_date: 结束日期
            page: 页码
            size: 每页数量

        Returns:
            (success, result)
        """
        try:
            # 解析日期
            start = datetime.strptime(start_date, '%Y-%m-%d')
            end = datetime.strptime(end_date, '%Y-%m-%d') + timedelta(days=1)

            # 查询订单
            query = Order.query.filter(
                Order.created_at >= start,
                Order.created_at < end,
                Order.payment_status == '已确认'
            ).order_by(Order.created_at.desc())

            total = query.count()
            orders = query.offset((page - 1) * size).limit(size).all()

            # 展开订单明细
            items = []
            for order in orders:
                for detail in order.order_details:
                    product = Product.query.filter_by(id=detail.product_id).first()
                    items.append({
                        'order_no': order.order_no,
                        'order_time': order.created_at.strftime('%Y-%m-%d %H:%M:%S'),
                        'barcode': detail.barcode,
                        'product_name': product.name if product else None,
                        'style_no': product.style_no if product else None,
                        'color': product.color if product else None,
                        'size': product.size if product else None,
                        'quantity': detail.quantity,
                        'unit_price': float(detail.unit_price),
                        'subtotal': float(detail.subtotal),
                        'discount': float(order.discount_amount),
                        'final_amount': float(order.final_amount),
                    })

            # 汇总
            total_amount = sum(float(order.final_amount) for order in orders)
            total_quantity = sum(
                sum(detail.quantity for detail in order.order_details)
                for order in orders
            )

            return True, {
                'items': items,
                'summary': {
                    'total_amount': total_amount,
                    'total_quantity': total_quantity,
                    'order_count': total,
                },
                'page': page,
                'size': size,
                'total': total,
            }

        except Exception as e:
            return False, f'获取销售报表失败: {str(e)}'

    @staticmethod
    def get_inventory_report():
        """
        获取库存盘点报表

        Returns:
            (success, result)
        """
        try:
            results = db.session.query(Inventory, Product).join(
                Product, Inventory.product_id == Product.id
            ).filter(Product.is_active == 1).all()

            items = []
            for inventory, product in results:
                items.append({
                    'barcode': product.barcode,
                    'name': product.name,
                    'style_no': product.style_no,
                    'category': product.category,
                    'color': product.color,
                    'size': product.size,
                    'purchase_price': float(product.purchase_price) if product.purchase_price else 0,
                    'sale_price': float(product.sale_price) if product.sale_price else 0,
                    'stock_quantity': inventory.stock_quantity,
                    'sold_quantity': inventory.sold_quantity,
                    'total_quantity': inventory.stock_quantity + inventory.sold_quantity,
                    'stock_value': float(product.purchase_price or 0) * inventory.stock_quantity,
                })

            # 汇总
            total_stock = sum(item['stock_quantity'] for item in items)
            total_sold = sum(item['sold_quantity'] for item in items)
            total_value = sum(item['stock_value'] for item in items)

            return True, {
                'items': items,
                'summary': {
                    'total_stock': total_stock,
                    'total_sold': total_sold,
                    'total_value': total_value,
                    'product_count': len(items),
                },
            }

        except Exception as e:
            return False, f'获取库存报表失败: {str(e)}'

    @staticmethod
    def get_financial_report(year, month):
        """
        获取财务报表

        Args:
            year: 年份
            month: 月份

        Returns:
            (success, result)
        """
        try:
            # 月份范围
            start_date = datetime(year, month, 1)
            if month == 12:
                end_date = datetime(year + 1, 1, 1)
            else:
                end_date = datetime(year, month + 1, 1)

            # 销售额
            orders = Order.query.filter(
                Order.created_at >= start_date,
                Order.created_at < end_date,
                Order.payment_status == '已确认'
            ).all()

            total_sales = sum(float(order.final_amount) for order in orders)
            total_discount = sum(float(order.discount_amount) for order in orders)
            order_count = len(orders)

            # 成本和利润
            total_cost = 0
            for order in orders:
                for detail in order.order_details:
                    product = Product.query.filter_by(id=detail.product_id).first()
                    if product:
                        total_cost += float(product.purchase_price) * detail.quantity

            gross_profit = total_sales - total_cost
            profit_rate = (gross_profit / total_sales * 100) if total_sales > 0 else 0

            # 日销售趋势
            daily_sales = {}
            for order in orders:
                day = order.created_at.day
                if day not in daily_sales:
                    daily_sales[day] = {'amount': 0, 'count': 0}
                daily_sales[day]['amount'] += float(order.final_amount)
                daily_sales[day]['count'] += 1

            return True, {
                'period': f'{year}-{month:02d}',
                'summary': {
                    'total_sales': total_sales,
                    'total_discount': total_discount,
                    'total_cost': total_cost,
                    'gross_profit': gross_profit,
                    'profit_rate': round(profit_rate, 2),
                    'order_count': order_count,
                },
                'daily_sales': [
                    {'day': day, 'amount': data['amount'], 'count': data['count']}
                    for day, data in sorted(daily_sales.items())
                ],
            }

        except Exception as e:
            return False, f'获取财务报表失败: {str(e)}'
