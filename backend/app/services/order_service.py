"""
订单服务 - 销售订单业务逻辑
"""
from datetime import datetime
from sqlalchemy import func
from app import db
from app.models.order import Order
from app.models.order_detail import OrderDetail
from app.models.price_adjustment import OrderPriceAdjustment
from app.models.product import Product
from app.models.inventory import Inventory
from app.services.barcode_service import BarcodeService
from app.services.inventory_service import InventoryService


class OrderService:
    """订单服务"""

    @staticmethod
    def scan_product(barcode):
        """
        扫码识别商品

        Args:
            barcode: 条码编号

        Returns:
            (success, result): 成功返回 (True, product_info)，失败返回 (False, error_message)
        """
        try:
            product = Product.query.filter_by(barcode=barcode, is_active=1).first()
            if not product:
                return False, f'条码 {barcode} 对应的商品不存在'

            inventory = Inventory.query.filter_by(product_id=product.id).first()

            result = product.to_dict()
            result['in_stock'] = inventory.stock_quantity > 0 if inventory else False
            result['stock_quantity'] = inventory.stock_quantity if inventory else 0

            return True, result

        except Exception as e:
            return False, f'扫码识别失败: {str(e)}'

    @staticmethod
    def create_order(items, discount_amount=0, created_by=None, customer_name=None, express_no=None, contact_phone=None, remarks=None, price_adjustments=None, payment_status=None, order_status=None):
        """
        创建销售订单

        Args:
            items: 商品列表 [{'product_id': 1, 'quantity': 2, 'unit_price': 100, 'original_price': 100}, ...]
            discount_amount: 总优惠金额（单品改价差价 + 整单折扣）
            created_by: 操作员
            customer_name: 客户名
            express_no: 快递单号
            contact_phone: 联系方式
            remarks: 备注
            price_adjustments: 单品改价列表 [{'product_id': 1, 'original_price': 100, 'adjusted_price': 80}, ...]
            payment_status: 支付状态 (unpaid/paid/partial/refunded/cancelled)
            order_status: 订单状态 (confirmed/shipped/completed/cancelled)

        Returns:
            (success, result): 成功返回 (True, order_dict)，失败返回 (False, error_message)
        """
        try:
            if not items:
                return False, '订单明细不能为空'

            price_adjustments = price_adjustments or []
            price_adj_map = {adj['product_id']: adj for adj in price_adjustments}

            order_no = BarcodeService.generate_order_no()

            total_amount_items = 0
            order_details = []

            for item in items:
                product_id = item.get('product_id')
                quantity = item.get('quantity', 1)
                unit_price = item.get('unit_price')
                original_price = item.get('original_price')

                product = Product.query.filter_by(id=product_id, is_active=1).first()
                if not product:
                    return False, f'商品ID {product_id} 不存在'

                inventory = Inventory.query.filter_by(product_id=product_id).first()
                if not inventory or inventory.stock_quantity < quantity:
                    return False, f'商品 {product.name} 库存不足'

                if original_price is None:
                    original_price = float(product.sale_price)
                if unit_price is None:
                    unit_price = original_price

                subtotal = unit_price * quantity
                total_amount_items += original_price * quantity

                order_details.append({
                    'product': product,
                    'quantity': quantity,
                    'unit_price': unit_price,
                    'subtotal': subtotal,
                    'barcode': product.barcode,
                    'original_price': original_price,
                })

            single_item_discount = 0
            for adj in price_adjustments:
                product_id = adj['product_id']
                original_price = adj['original_price']
                adjusted_price = adj['adjusted_price']
                item_data = next((d for d in order_details if d['product'].id == product_id), None)
                if item_data:
                    quantity = item_data['quantity']
                    single_item_discount += (original_price - adjusted_price) * quantity

            total_discount = float(discount_amount or 0)
            order_discount = total_discount - single_item_discount
            if order_discount < 0:
                order_discount = 0
            final_amount = total_amount_items - total_discount
            if final_amount < 0:
                return False, '优惠金额不能大于订单总金额'

            order = Order(
                order_no=order_no,
                total_amount=total_amount_items,
                discount_amount=total_discount,
                final_amount=final_amount,
                payment_status=payment_status or 'paid',
                order_status=order_status or 'confirmed',
                created_by=created_by,
                synced=1,
                customer_name=customer_name,
                express_no=express_no,
                contact_phone=contact_phone,
                remarks=remarks,
            )
            db.session.add(order)
            db.session.flush()

            product_to_detail_map = {}

            for detail_data in order_details:
                detail = OrderDetail(
                    order_id=order.id,
                    product_id=detail_data['product'].id,
                    quantity=detail_data['quantity'],
                    unit_price=detail_data['unit_price'],
                    subtotal=detail_data['subtotal'],
                    barcode=detail_data['barcode'],
                )
                db.session.add(detail)
                db.session.flush()
                product_to_detail_map[detail_data['product'].id] = detail.id

                inventory = Inventory.query.filter_by(product_id=detail_data['product'].id).first()
                inventory.stock_quantity -= detail_data['quantity']
                inventory.sold_quantity += detail_data['quantity']
                inventory.last_updated = datetime.now()

            for adj in price_adjustments:
                product_id = adj['product_id']
                original_price = adj['original_price']
                adjusted_price = adj['adjusted_price']
                quantity = next((d['quantity'] for d in order_details if d['product'].id == product_id), 1)
                discount = (original_price - adjusted_price) * quantity
                product = Product.query.filter_by(id=product_id).first()
                style_no = product.style_no if product else f'ID{product_id}'
                adjustment = OrderPriceAdjustment(
                    order_id=order.id,
                    order_detail_id=product_to_detail_map.get(product_id),
                    original_price=original_price,
                    adjusted_price=adjusted_price,
                    adjustment_type='单品改价',
                    reason=f'{style_no}: 优惠 {discount} 元',
                )
                db.session.add(adjustment)

            if order_discount > 0:
                amount_after_item_adj = total_amount_items - single_item_discount
                discount_rate = round((amount_after_item_adj - order_discount) / amount_after_item_adj * 10, 1) if amount_after_item_adj > 0 else 0
                discount_rate_display = int(discount_rate) if discount_rate == int(discount_rate) else discount_rate
                discount_rate_decimal = str(round(1 - order_discount / amount_after_item_adj, 4)) if amount_after_item_adj > 0 else '0'
                adjustment = OrderPriceAdjustment(
                    order_id=order.id,
                    original_price=amount_after_item_adj,
                    adjusted_price=final_amount,
                    adjustment_type='整单折扣',
                    reason=f'整单{discount_rate_display}折: 优惠 {round(order_discount, 2)} 元',
                    exp1=discount_rate_decimal,
                )
                db.session.add(adjustment)

            db.session.commit()

            return True, order.to_dict(include_details=True)

        except Exception as e:
            db.session.rollback()
            return False, f'创建订单失败: {str(e)}'

    @staticmethod
    def get_order_list(page=1, size=20, date=None, start_date=None, end_date=None, order_no=None):
        """
        获取订单列表

        Args:
            page: 页码
            size: 每页数量
            date: 日期筛选 (YYYY-MM-DD) - 兼容旧接口
            start_date: 开始日期 (YYYY-MM-DD)
            end_date: 结束日期 (YYYY-MM-DD)
            order_no: 订单号筛选

        Returns:
            (success, result): 成功返回 (True, {items, total, page, size})，失败返回 (False, error_message)
        """
        try:
            query = Order.query

            # 日期段筛选（优先）
            if start_date and end_date:
                try:
                    sd = datetime.strptime(start_date, '%Y-%m-%d').date()
                    ed = datetime.strptime(end_date, '%Y-%m-%d').date()
                    query = query.filter(
                        func.cast(Order.created_at, db.Date) >= sd,
                        func.cast(Order.created_at, db.Date) <= ed
                    )
                except ValueError:
                    return False, '日期格式错误，请使用 YYYY-MM-DD 格式'
            elif start_date:
                try:
                    sd = datetime.strptime(start_date, '%Y-%m-%d').date()
                    query = query.filter(func.cast(Order.created_at, db.Date) >= sd)
                except ValueError:
                    return False, '开始日期格式错误'
            elif end_date:
                try:
                    ed = datetime.strptime(end_date, '%Y-%m-%d').date()
                    query = query.filter(func.cast(Order.created_at, db.Date) <= ed)
                except ValueError:
                    return False, '结束日期格式错误'
            elif date:
                # 兼容旧接口：单日期筛选
                try:
                    target_date = datetime.strptime(date, '%Y-%m-%d').date()
                    query = query.filter(
                        func.cast(Order.created_at, db.Date) == target_date
                    )
                except ValueError:
                    return False, '日期格式错误，请使用 YYYY-MM-DD 格式'

            # 订单号筛选
            if order_no:
                query = query.filter(Order.order_no.like(f'%{order_no}%'))

            # 总数
            total = query.count()

            # 分页
            orders = query.order_by(Order.created_at.desc()) \
                .offset((page - 1) * size) \
                .limit(size) \
                .all()

            return True, {
                'items': [order.to_dict() for order in orders],
                'total': total,
                'page': page,
                'size': size,
                'pages': (total + size - 1) // size,
            }

        except Exception as e:
            return False, f'获取订单列表失败: {str(e)}'

    @staticmethod
    def get_order_statistics(date=None, start_date=None, end_date=None, order_no=None):
        """
        获取订单统计数据

        Returns:
            (success, result): 成功返回 (True, {total_orders, revenue_orders, total_quantity, total_revenue})
        """
        try:
            query = Order.query

            if start_date and end_date:
                try:
                    sd = datetime.strptime(start_date, '%Y-%m-%d').date()
                    ed = datetime.strptime(end_date, '%Y-%m-%d').date()
                    query = query.filter(
                        func.cast(Order.created_at, db.Date) >= sd,
                        func.cast(Order.created_at, db.Date) <= ed
                    )
                except ValueError:
                    return False, '日期格式错误'
            elif start_date:
                try:
                    sd = datetime.strptime(start_date, '%Y-%m-%d').date()
                    query = query.filter(func.cast(Order.created_at, db.Date) >= sd)
                except ValueError:
                    return False, '开始日期格式错误'
            elif end_date:
                try:
                    ed = datetime.strptime(end_date, '%Y-%m-%d').date()
                    query = query.filter(func.cast(Order.created_at, db.Date) <= ed)
                except ValueError:
                    return False, '结束日期格式错误'
            elif date:
                try:
                    target_date = datetime.strptime(date, '%Y-%m-%d').date()
                    query = query.filter(func.cast(Order.created_at, db.Date) == target_date)
                except ValueError:
                    return False, '日期格式错误'

            if order_no:
                query = query.filter(Order.order_no.like(f'%{order_no}%'))

            # 订单总数
            total_orders = query.count()

            # 收入订单：支付状态不等于未支付和退款，且订单状态不等于取消
            revenue_orders = query.filter(
                Order.payment_status.notin_(['unpaid', 'refunded']),
                Order.order_status != 'cancelled'
            ).count()

            # 收入订单ID（有效订单）
            revenue_order_ids = [o.id for o in query.filter(
                Order.payment_status.notin_(['unpaid', 'refunded']),
                Order.order_status != 'cancelled'
            ).with_entities(Order.id).all()]
            total_quantity = 0
            total_revenue = 0.0
            total_purchase_cost = 0.0
            if revenue_order_ids:
                # 总件数（仅收入订单）
                total_quantity = db.session.query(
                    func.coalesce(func.sum(OrderDetail.quantity), 0)
                ).filter(OrderDetail.order_id.in_(revenue_order_ids)).scalar()

                # 总实收金额
                total_revenue = db.session.query(
                    func.coalesce(func.sum(Order.final_amount), 0)
                ).filter(Order.id.in_(revenue_order_ids)).scalar()

                # 总进货金额
                total_purchase_cost = db.session.query(
                    func.coalesce(func.sum(Product.purchase_price * OrderDetail.quantity), 0)
                ).filter(
                    OrderDetail.order_id.in_(revenue_order_ids),
                    OrderDetail.product_id == Product.id
                ).scalar()

            total_revenue = float(total_revenue)
            total_purchase_cost = float(total_purchase_cost)
            total_profit = round(total_revenue - total_purchase_cost, 2)
            total_profit_rate = round(total_profit / total_purchase_cost * 100, 1) if total_purchase_cost > 0 else 0
            total_gross_margin = round(total_profit / total_revenue * 100, 1) if total_revenue > 0 else 0

            return True, {
                'total_orders': total_orders,
                'revenue_orders': revenue_orders,
                'total_quantity': int(total_quantity),
                'total_revenue': total_revenue,
                'total_purchase_cost': total_purchase_cost,
                'total_profit': total_profit,
                'total_profit_rate': total_profit_rate,
                'total_gross_margin': total_gross_margin,
            }

        except Exception as e:
            return False, f'获取订单统计失败: {str(e)}'

    @staticmethod
    def get_order_detail(order_id):
        """
        获取订单详情

        Args:
            order_id: 订单ID

        Returns:
            (success, result): 成功返回 (True, order_dict)，失败返回 (False, error_message)
        """
        try:
            order = Order.query.filter_by(id=order_id).first()
            if not order:
                return False, f'订单ID {order_id} 不存在'

            return True, order.to_dict(include_details=True)

        except Exception as e:
            return False, f'获取订单详情失败: {str(e)}'

    @staticmethod
    def adjust_order_price(order_id, adjustment_type, adjustment_data):
        """
        调整订单价格

        Args:
            order_id: 订单ID
            adjustment_type: 调整类型 ('item' 单品改价, 'order' 整单折扣)
            adjustment_data: 调整数据

        Returns:
            (success, result): 成功返回 (True, order_dict)，失败返回 (False, error_message)
        """
        try:
            order = Order.query.filter_by(id=order_id).first()
            if not order:
                return False, f'订单ID {order_id} 不存在'

            if adjustment_type == 'item':
                # 单品改价
                detail_id = adjustment_data.get('order_detail_id')
                new_price = adjustment_data.get('new_price')
                reason = adjustment_data.get('reason', '')

                if not detail_id:
                    return False, '订单明细ID不能为空'
                if new_price is None:
                    return False, '新价格不能为空'

                detail = OrderDetail.query.filter_by(id=detail_id, order_id=order_id).first()
                if not detail:
                    return False, f'订单明细ID {detail_id} 不存在'

                original_price = float(detail.unit_price)
                price_diff = (original_price - new_price) * detail.quantity

                # 记录价格调整
                adjustment = OrderPriceAdjustment(
                    order_id=order_id,
                    order_detail_id=detail_id,
                    original_price=original_price,
                    adjusted_price=new_price,
                    adjustment_type='单品改价',
                    reason=reason,
                )
                db.session.add(adjustment)

                # 更新订单明细
                detail.unit_price = new_price
                detail.subtotal = new_price * detail.quantity

                # 重新计算订单总金额
                total_amount = sum(float(d.subtotal) for d in order.order_details)
                order.total_amount = total_amount
                order.final_amount = total_amount - float(order.discount_amount)

            elif adjustment_type == 'order':
                # 整单折扣
                discount_amount = adjustment_data.get('discount_amount')
                reason = adjustment_data.get('reason', '')

                if discount_amount is None:
                    return False, '优惠金额不能为空'

                if discount_amount < 0:
                    return False, '优惠金额不能为负数'

                total_amount = float(order.total_amount)
                if discount_amount > total_amount:
                    return False, '优惠金额不能大于订单总金额'

                # 记录价格调整
                adjustment = OrderPriceAdjustment(
                    order_id=order_id,
                    original_price=total_amount,
                    adjusted_price=total_amount - discount_amount,
                    adjustment_type='整单折扣',
                    reason=reason,
                )
                db.session.add(adjustment)

                # 更新订单
                order.discount_amount = discount_amount
                order.final_amount = total_amount - discount_amount

            else:
                return False, f'不支持的调整类型: {adjustment_type}'

            db.session.commit()

            return True, order.to_dict(include_details=True)

        except Exception as e:
            db.session.rollback()
            return False, f'调整订单价格失败: {str(e)}'

    @staticmethod
    def upload_offline_orders(orders_data):
        """
        上传离线订单

        Args:
            orders_data: 离线订单数据列表

        Returns:
            (success_orders, failed_orders)
        """
        success_orders = []
        failed_orders = []

        for order_data in orders_data:
            items = order_data.get('items', [])
            discount_amount = order_data.get('discount_amount', 0)
            created_by = order_data.get('created_by')
            original_order_no = order_data.get('order_no')

            success, result = OrderService.create_order(items, discount_amount, created_by)
            if success:
                success_orders.append({
                    'original_order_no': original_order_no,
                    'new_order_no': result['order_no'],
                    'order_id': result['id'],
                })
            else:
                failed_orders.append({
                    'original_order_no': original_order_no,
                    'error': result,
                })

        return success_orders, failed_orders

    @staticmethod
    def update_order_info(order_id, data):
        try:
            order = Order.query.filter_by(id=order_id).first()
            if not order:
                return False, f'订单ID {order_id} 不存在'

            if 'customer_name' in data:
                order.customer_name = data['customer_name']
            if 'contact_phone' in data:
                order.contact_phone = data['contact_phone']
            if 'express_no' in data:
                order.express_no = data['express_no']
            if 'remarks' in data:
                order.remarks = data['remarks']
            if 'payment_status' in data:
                order.payment_status = data['payment_status']
            if 'order_status' in data:
                order.order_status = data['order_status']

            order.updated_at = datetime.now()

            db.session.commit()

            return True, order.to_dict(include_details=True)

        except Exception as e:
            db.session.rollback()
            return False, f'更新订单信息失败: {str(e)}'

    @staticmethod
    def cancel_order(order_id):
        try:
            order = Order.query.filter_by(id=order_id).first()
            if not order:
                return False, f'订单ID {order_id} 不存在'

            restored_items = []

            for detail in order.order_details:
                inventory = Inventory.query.filter_by(product_id=detail.product_id).first()
                if inventory:
                    inventory.stock_quantity += detail.quantity
                    inventory.sold_quantity -= detail.quantity
                    inventory.last_updated = datetime.now()
                    restored_items.append({
                        'product_id': detail.product_id,
                        'quantity': detail.quantity
                    })

            OrderPriceAdjustment.query.filter_by(order_id=order_id).delete()
            OrderDetail.query.filter_by(order_id=order_id).delete()

            db.session.delete(order)
            db.session.commit()

            return True, {'order_id': order_id, 'restored_items': restored_items}

        except Exception as e:
            db.session.rollback()
            return False, f'退单失败: {str(e)}'

    @staticmethod
    def remove_order_detail(order_id, detail_id):
        try:
            order = Order.query.filter_by(id=order_id).first()
            if not order:
                return False, f'订单ID {order_id} 不存在'

            detail = OrderDetail.query.filter_by(id=detail_id, order_id=order_id).first()
            if not detail:
                return False, f'订单明细ID {detail_id} 不存在'

            inventory = Inventory.query.filter_by(product_id=detail.product_id).first()
            if inventory:
                inventory.stock_quantity += detail.quantity
                inventory.sold_quantity -= detail.quantity
                inventory.last_updated = datetime.now()

            restored = {
                'product_id': detail.product_id,
                'quantity': detail.quantity,
            }

            OrderPriceAdjustment.query.filter_by(order_detail_id=detail_id).delete()
            db.session.delete(detail)
            db.session.flush()

            remaining_details = OrderDetail.query.filter(
                OrderDetail.order_id == order_id,
                OrderDetail.id != detail_id,
            ).all()

            if not remaining_details:
                OrderPriceAdjustment.query.filter_by(order_id=order_id).delete()
                db.session.delete(order)
                db.session.commit()
                return True, {
                    'order_deleted': True,
                    'order_id': order_id,
                    'restored': restored,
                }

            item_adj_map = {}
            for adj in OrderPriceAdjustment.query.filter(
                OrderPriceAdjustment.order_id == order_id,
                OrderPriceAdjustment.adjustment_type == '单品改价',
                OrderPriceAdjustment.order_detail_id.isnot(None),
            ).all():
                item_adj_map[adj.order_detail_id] = adj

            new_total = 0
            single_item_discount = 0
            for d in remaining_details:
                adj = item_adj_map.get(d.id)
                if adj and adj.original_price:
                    new_total += float(adj.original_price) * d.quantity
                    if adj.adjusted_price:
                        single_item_discount += (float(adj.original_price) - float(adj.adjusted_price)) * d.quantity
                else:
                    new_total += float(d.subtotal)
            new_total = round(new_total, 2)
            single_item_discount = round(single_item_discount, 2)

            order_discount_adj = OrderPriceAdjustment.query.filter(
                OrderPriceAdjustment.order_id == order_id,
                OrderPriceAdjustment.order_detail_id == None,
                OrderPriceAdjustment.adjustment_type == '整单折扣',
            ).first()

            if order_discount_adj and order_discount_adj.exp1:
                discount_rate = float(order_discount_adj.exp1)
                amount_after_item_adj = new_total - single_item_discount
                new_order_discount = round(amount_after_item_adj * (1 - discount_rate), 2)
            else:
                new_order_discount = 0

            new_discount = round(single_item_discount + new_order_discount, 2)
            new_final = round(new_total - new_discount, 2)

            order.total_amount = new_total
            order.discount_amount = new_discount
            order.final_amount = new_final

            if order_discount_adj:
                order_discount_adj.original_price = new_total - single_item_discount
                order_discount_adj.adjusted_price = new_final
                discount_rate_val = float(order_discount_adj.exp1) if order_discount_adj.exp1 else 0
                discount_rate_display = round(discount_rate_val * 10, 1)
                discount_rate_display = int(discount_rate_display) if discount_rate_display == int(discount_rate_display) else discount_rate_display
                order_discount_adj.reason = f'整单{discount_rate_display}折: 优惠 {new_order_discount} 元'

            db.session.commit()

            return True, {
                'order_deleted': False,
                'order': order.to_dict(include_details=True),
                'restored': restored,
            }

        except Exception as e:
            db.session.rollback()
            return False, f'删除订单明细失败: {str(e)}'
