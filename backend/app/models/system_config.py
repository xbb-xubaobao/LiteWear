"""
系统配置表模型
"""
from app import db


class SystemConfig(db.Model):
    """系统配置表"""
    __tablename__ = 'system_configs'

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    config_key = db.Column(db.String(100), unique=True, nullable=False, index=True, comment='配置项键')
    config_value = db.Column(db.String(500), comment='配置项值')
    description = db.Column(db.String(500), comment='说明')

    # 扩展字段
    exp1 = db.Column(db.String(255), comment='扩展字段1')
    exp2 = db.Column(db.String(255), comment='扩展字段2')
    exp3 = db.Column(db.String(255), comment='扩展字段3')
    exp4 = db.Column(db.String(255), comment='扩展字段4')
    exp5 = db.Column(db.String(255), comment='扩展字段5')
    exp6 = db.Column(db.String(255), comment='扩展字段6')

    def to_dict(self):
        """转换为字典"""
        return {
            'id': self.id,
            'config_key': self.config_key,
            'config_value': self.config_value,
            'description': self.description,
            'exp1': self.exp1,
            'exp2': self.exp2,
            'exp3': self.exp3,
            'exp4': self.exp4,
            'exp5': self.exp5,
            'exp6': self.exp6,
        }

    @classmethod
    def get_config(cls, key, default=None):
        """获取配置值"""
        config = cls.query.filter_by(config_key=key).first()
        return config.config_value if config else default

    @classmethod
    def set_config(cls, key, value, description=None):
        """设置配置值"""
        config = cls.query.filter_by(config_key=key).first()
        if config:
            config.config_value = value
            if description:
                config.description = description
        else:
            config = cls(config_key=key, config_value=value, description=description)
            db.session.add(config)
        db.session.commit()
        return config

    def __repr__(self):
        return f'<SystemConfig {self.config_key}={self.config_value}>'
