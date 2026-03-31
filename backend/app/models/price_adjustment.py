"""
价格调整记录表模型
"""
from datetime import datetime
from app import db


class OrderPriceAdjustment(db.Model):
    """价格调整记录表"""
    __tablename__ = 'order_price_adjustments'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False, index=True, comment='订单ID')
    order_detail_id = db.Column(db.Integer, db.ForeignKey('order_details.id'), nullable=True, comment='订单明细ID')
    original_price = db.Column(db.Numeric(10, 2), default=0, comment='原价')
    adjusted_price = db.Column(db.Numeric(10, 2), default=0, comment='调整后价格')
    adjustment_type = db.Column(db.String(50), comment='调整类型（单品改价/整单折扣）')
    reason = db.Column(db.String(500), comment='调整原因')

    # 扩展字段
    exp1 = db.Column(db.String(255), comment='扩展字段1')
    exp2 = db.Column(db.String(255), comment='扩展字段2')
    exp3 = db.Column(db.String(255), comment='扩展字段3')
    exp4 = db.Column(db.String(255), comment='扩展字段4')
    exp5 = db.Column(db.String(255), comment='扩展字段5')
    exp6 = db.Column(db.String(255), comment='扩展字段6')

    created_at = db.Column(db.DateTime, default=datetime.now, comment='调整时间')

    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'order_id': self.order_id,
            'order_detail_id': self.order_detail_id,
            'original_price': float(self.original_price) if self.original_price else 0,
            'adjusted_price': float(self.adjusted_price) if self.adjusted_price else 0,
            'adjustment_type': self.adjustment_type,
            'reason': self.reason,
            'exp1': self.exp1,
            'exp2': self.exp2,
            'exp3': self.exp3,
            'exp4': self.exp4,
            'exp5': self.exp5,
            'exp6': self.exp6,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None,
        }

    def __repr__(self):
        return f'<OrderPriceAdjustment order_id={self.order_id}>'
