"""
订单明细表模型
"""
from app import db


class OrderDetail(db.Model):
    """订单明细表"""
    __tablename__ = 'order_details'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False, index=True, comment='订单ID')
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False, index=True, comment='商品ID')
    quantity = db.Column(db.Integer, default=1, comment='购买数量')
    unit_price = db.Column(db.Numeric(10, 2), default=0, comment='单价')
    subtotal = db.Column(db.Numeric(10, 2), default=0, comment='小计')
    barcode = db.Column(db.String(50), comment='条码（冗余存储）')

    # 扩展字段
    exp1 = db.Column(db.String(255), comment='扩展字段1')
    exp2 = db.Column(db.String(255), comment='扩展字段2')
    exp3 = db.Column(db.String(255), comment='扩展字段3')
    exp4 = db.Column(db.String(255), comment='扩展字段4')
    exp5 = db.Column(db.String(255), comment='扩展字段5')
    exp6 = db.Column(db.String(255), comment='扩展字段6')

    # 关联关系
    price_adjustments = db.relationship('OrderPriceAdjustment', backref='order_detail', lazy=True)

    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'order_id': self.order_id,
            'product_id': self.product_id,
            'quantity': self.quantity,
            'unit_price': float(self.unit_price) if self.unit_price else 0,
            'subtotal': float(self.subtotal) if self.subtotal else 0,
            'barcode': self.barcode,
            'exp1': self.exp1,
            'exp2': self.exp2,
            'exp3': self.exp3,
            'exp4': self.exp4,
            'exp5': self.exp5,
            'exp6': self.exp6,
            # 关联商品信息（使用前端期望的字段名）
            'product_name': self.product.name if self.product else None,
            'style_no': self.product.style_no if self.product else None,
            'color': self.product.color if self.product else None,
            'size': self.product.size if self.product else None,
            'sale_price': float(self.product.sale_price) if self.product and self.product.sale_price else None,
            'purchase_price': float(self.product.purchase_price) if self.product and self.product.purchase_price else None,
        }

    def __repr__(self):
        return f'<OrderDetail order_id={self.order_id} product_id={self.product_id}>'
