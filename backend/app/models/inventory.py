"""
库存表模型
"""
from datetime import datetime
from app import db


class Inventory(db.Model):
    """库存表"""
    __tablename__ = 'inventory'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    product_id = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False, index=True, comment='商品ID')
    stock_quantity = db.Column(db.Integer, default=0, comment='在库数量')
    sold_quantity = db.Column(db.Integer, default=0, comment='已售数量')

    # 扩展字段
    exp1 = db.Column(db.String(255), comment='扩展字段1')
    exp2 = db.Column(db.String(255), comment='扩展字段2')
    exp3 = db.Column(db.String(255), comment='扩展字段3')
    exp4 = db.Column(db.String(255), comment='扩展字段4')
    exp5 = db.Column(db.String(255), comment='扩展字段5')
    exp6 = db.Column(db.String(255), comment='扩展字段6')

    last_updated = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now, comment='最后更新时间')

    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'product_id': self.product_id,
            'stock_quantity': self.stock_quantity,
            'sold_quantity': self.sold_quantity,
            'exp1': self.exp1,
            'exp2': self.exp2,
            'exp3': self.exp3,
            'exp4': self.exp4,
            'exp5': self.exp5,
            'exp6': self.exp6,
            'last_updated': self.last_updated.strftime('%Y-%m-%d %H:%M:%S') if self.last_updated else None,
            # 关联商品信息
            'product_name': self.product.name if self.product else None,
            'product_barcode': self.product.barcode if self.product else None,
            'product_style_no': self.product.style_no if self.product else None,
        }

    def __repr__(self):
        return f'<Inventory product_id={self.product_id} stock={self.stock_quantity}>'
