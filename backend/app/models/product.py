"""
商品信息表模型
"""
from datetime import datetime
from app import db


class Product(db.Model):
    """商品信息表"""
    __tablename__ = 'products'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    barcode = db.Column(db.String(50), unique=True, nullable=False, index=True, comment='条码编号')
    name = db.Column(db.String(200), nullable=False, comment='商品名称')
    style_no = db.Column(db.String(100), index=True, comment='款号')
    category = db.Column(db.String(100), comment='类别')
    size = db.Column(db.String(50), comment='尺码')
    color = db.Column(db.String(100), comment='颜色')
    purchase_price = db.Column(db.Numeric(10, 2), default=0, comment='进货价')
    sale_price = db.Column(db.Numeric(10, 2), default=0, comment='销售价')
    supplier = db.Column(db.String(200), comment='供应商')

    # 面料信息（最多5种）
    fabric1 = db.Column(db.String(100), comment='面料1')
    fabric1_ratio = db.Column(db.String(20), comment='面料1比例')
    fabric2 = db.Column(db.String(100), comment='面料2')
    fabric2_ratio = db.Column(db.String(20), comment='面料2比例')
    fabric3 = db.Column(db.String(100), comment='面料3')
    fabric3_ratio = db.Column(db.String(20), comment='面料3比例')
    fabric4 = db.Column(db.String(100), comment='面料4')
    fabric4_ratio = db.Column(db.String(20), comment='面料4比例')
    fabric5 = db.Column(db.String(100), comment='面料5')
    fabric5_ratio = db.Column(db.String(20), comment='面料5比例')

    grade = db.Column(db.String(50), comment='等级')
    origin = db.Column(db.String(100), comment='产地')

    # 扩展字段
    exp1 = db.Column(db.String(255), comment='扩展字段1')
    exp2 = db.Column(db.String(255), comment='扩展字段2')
    exp3 = db.Column(db.String(255), comment='扩展字段3')
    exp4 = db.Column(db.String(255), comment='扩展字段4')
    exp5 = db.Column(db.String(255), comment='扩展字段5')
    exp6 = db.Column(db.String(255), comment='扩展字段6')
    export_count = db.Column(db.Integer, default=0, comment='导出次数')

    created_at = db.Column(db.DateTime, default=datetime.now, comment='创建时间')
    updated_at = db.Column(db.DateTime, default=datetime.now, onupdate=datetime.now, comment='更新时间')
    is_active = db.Column(db.SmallInteger, default=1, comment='是否有效（软删除标记）')

    # 关联关系
    inventory = db.relationship('Inventory', backref='product', uselist=False, lazy=True)
    order_details = db.relationship('OrderDetail', backref='product', lazy=True)

    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'barcode': self.barcode,
            'name': self.name,
            'style_no': self.style_no,
            'category': self.category,
            'size': self.size,
            'color': self.color,
            'purchase_price': float(self.purchase_price) if self.purchase_price else 0,
            'sale_price': float(self.sale_price) if self.sale_price else 0,
            'supplier': self.supplier,
            'fabric1': self.fabric1,
            'fabric1_ratio': self.fabric1_ratio,
            'fabric2': self.fabric2,
            'fabric2_ratio': self.fabric2_ratio,
            'fabric3': self.fabric3,
            'fabric3_ratio': self.fabric3_ratio,
            'fabric4': self.fabric4,
            'fabric4_ratio': self.fabric4_ratio,
            'fabric5': self.fabric5,
            'fabric5_ratio': self.fabric5_ratio,
            'grade': self.grade,
            'origin': self.origin,
            'exp1': self.exp1,
            'exp2': self.exp2,
            'exp3': self.exp3,
            'exp4': self.exp4,
            'exp5': self.exp5,
            'exp6': self.exp6,
            'export_count': self.export_count or 0,
            'created_at': self.created_at.strftime('%Y-%m-%d %H:%M:%S') if self.created_at else None,
            'updated_at': self.updated_at.strftime('%Y-%m-%d %H:%M:%S') if self.updated_at else None,
            'is_active': self.is_active,
            'stock_quantity': self.inventory.stock_quantity if self.inventory else 0,
            'sold_quantity': self.inventory.sold_quantity if self.inventory else 0,
        }

    def __repr__(self):
        return f'<Product {self.barcode}: {self.name}>'
