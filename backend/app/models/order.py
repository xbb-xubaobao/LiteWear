"""
销售订单表模型
"""
from datetime import datetime
from app import db


class Order(db.Model):
    """销售订单表"""
    __tablename__ = 'orders'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    order_no = db.Column(db.String(50), unique=True, nullable=False, index=True, comment='订单号')
    total_amount = db.Column(db.Numeric(10, 2), default=0, comment='订单总金额')
    discount_amount = db.Column(db.Numeric(10, 2), default=0, comment='优惠金额')
    final_amount = db.Column(db.Numeric(10, 2), default=0, comment='实收金额')
    payment_status = db.Column(db.String(20), default='paid', comment='支付状态')
    order_status = db.Column(db.String(20), default='confirmed', comment='订单状态')
    customer_name = db.Column(db.String(100), comment='客户名')
    express_no = db.Column(db.String(100), comment='快递单号')
    contact_phone = db.Column(db.String(50), comment='联系方式')
    remarks = db.Column(db.String(1000), comment='备注')

    # 扩展字段
    exp1 = db.Column(db.String(255), comment='扩展字段1')
    exp2 = db.Column(db.String(255), comment='扩展字段2')
    exp3 = db.Column(db.String(255), comment='扩展字段3')
    exp4 = db.Column(db.String(255), comment='扩展字段4')
    exp5 = db.Column(db.String(255), comment='扩展字段5')
    exp6 = db.Column(db.String(255), comment='扩展字段6')

    created_at = db.Column(db.DateTime, default=datetime.now, index=True, comment='下单时间')
    created_by = db.Column(db.String(100), comment='操作员')
    synced = db.Column(db.SmallInteger, default=1, comment='是否已同步到服务器')

    # 关联关系
    order_details = db.relationship('OrderDetail', backref='order', lazy=True, cascade='all, delete-orphan')
    price_adjustments = db.relationship('OrderPriceAdjustment', backref='order', lazy=True)

    def to_dict(self, include_details=False):
        """转换为字典"""
        total_quantity = sum(detail.quantity for detail in self.order_details)
        purchase_cost = sum(
            float(detail.product.purchase_price) * detail.quantity
            for detail in self.order_details
            if detail.product and detail.product.purchase_price
        )
        result = {
            'id': self.id,
            'order_no': self.order_no,
            'total_amount': float(self.total_amount) if self.total_amount else 0,
            'discount_amount': float(self.discount_amount) if self.discount_amount else 0,
            'final_amount': float(self.final_amount) if self.final_amount else 0,
            'payment_status': self.payment_status,
            'order_status': self.order_status,
            'customer_name': self.customer_name,
            'express_no': self.express_no,
            'contact_phone': self.contact_phone,
            'remarks': self.remarks,
            'exp1': self.exp1,
            'exp2': self.exp2,
            'exp3': self.exp3,
            'exp4': self.exp4,
            'exp5': self.exp5,
            'exp6': self.exp6,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None,
            'created_by': self.created_by,
            'synced': self.synced,
            'item_count': len(self.order_details),
            'total_quantity': total_quantity,
            'purchase_cost': round(purchase_cost, 2),
        }

        if include_details:
            result['items'] = [detail.to_dict() for detail in self.order_details]
            result['details'] = result['items']  # 兼容旧字段
            result['adjustments'] = [adj.to_dict() for adj in self.price_adjustments]
            result['price_adjustments'] = result['adjustments']  # 兼容旧字段

        return result

    def __repr__(self):
        return f'<Order {self.order_no}>'
