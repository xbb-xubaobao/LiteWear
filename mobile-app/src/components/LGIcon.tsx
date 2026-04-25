import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  AntDesign,
  Entypo,
  EvilIcons,
  Feather,
  FontAwesome,
  FontAwesome5,
  Fontisto,
  Foundation,
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
  Octicons,
  SimpleLineIcons,
  Zocial,
} from '@expo/vector-icons';

type IconLibrary =
  | 'AntDesign'
  | 'Entypo'
  | 'EvilIcons'
  | 'Feather'
  | 'FontAwesome'
  | 'FontAwesome5'
  | 'Fontisto'
  | 'Foundation'
  | 'Ionicons'
  | 'MaterialCommunityIcons'
  | 'MaterialIcons'
  | 'Octicons'
  | 'SimpleLineIcons'
  | 'Zocial';

type IconEntry = {
  library: IconLibrary;
  name: string;
};

interface LGIconProps {
  name: string;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}

const ICON_COMPONENTS: Record<IconLibrary, React.ComponentType<any>> = {
  AntDesign,
  Entypo,
  EvilIcons,
  Feather,
  FontAwesome,
  FontAwesome5,
  Fontisto,
  Foundation,
  Ionicons,
  MaterialCommunityIcons,
  MaterialIcons,
  Octicons,
  SimpleLineIcons,
  Zocial,
};

const ICON_MAP: Record<string, IconEntry> = {
  // 底部导航
  'cash-register': { library: 'Entypo', name: 'shopping-cart' },                       // 销售Tab
  'file-document': { library: 'Ionicons', name: 'gift-sharp' },      // 订单Tab
  'tshirt-crew': { library: 'Ionicons', name: 'shirt' },                // 商品Tab
  'settings': { library: 'Ionicons', name: 'settings' },                  // 设置Tab

  // 操作图标
  'barcode-scan': { library: 'Ionicons', name: 'barcode-outline' },             // 销售首页扫码按钮、扫码页、BarcodeInput组件
  'tag': { library: 'Entypo', name: 'price-tag' },                       // 销售首页商品标签
  'check-circle': { library: 'Ionicons', name: 'bag-handle-sharp' },            // 销售首页确认按钮
  'plus-circle': { library: 'AntDesign', name: 'skin' },           // 商品列表页新增商品按钮
  'add-circle': { library: 'Ionicons', name: 'add-circle-sharp' },           // 商品列表页添加按钮
  'magnify': { library: 'Ionicons', name: 'search' },                             // 商品列表页搜索框
  'content-copy': { library: 'MaterialIcons', name: 'content-copy' },                // 商品卡片复制条码
  'delete-outline': { library: 'Octicons', name: 'trash' },             // 商品卡片删除、购物车删除
  'delete': { library: 'Ionicons', name: 'trash' },                               // 设置页清除缓存
  'minus': { library: 'Ionicons', name: 'remove' },                               // 购物车减少数量
  'plus': { library: 'Ionicons', name: 'add' },                                   // 购物车增加数量
  'keyboard': { library: 'MaterialCommunityIcons', name: 'keyboard' },                    // 扫码页切换手动输入
  'cart-plus': { library: 'MaterialIcons', name: 'add-shopping-cart' },                           // 扫码页加入购物车
  'cart-plus-empty': { library: 'FontAwesome5', name: 'cart-plus' },            // 销售首页空购物车图标
  'cart-check': { library: 'MaterialIcons', name: 'add-shopping-cart' },                          // 扫码页确认加入
  'close': { library: 'Ionicons', name: 'close' },                                // 扫码页取消操作
  'close-circle': { library: 'Ionicons', name: 'close-circle' },                // BarcodeInput清除输入
  'arrow-left': { library: 'Ionicons', name: 'arrow-back' },                    // 扫码页返回
  'pencil': { library: 'Ionicons', name: 'pencil' },                              // 设置页编辑按钮（API地址、操作员）
  'sync': { library: 'Ionicons', name: 'refresh' },                               // 设置页同步数据
  'clock-outline': { library: 'Ionicons', name: 'time-outline' },               // 设置页最后同步时间
  'information': { library: 'Ionicons', name: 'information-circle-outline' },     // 设置页关于系统
  'cellphone': { library: 'Ionicons', name: 'phone-portrait-outline' },           // 设置页设备信息
  'calendar': { library: 'Ionicons', name: 'calendar-outline' },                  // 订单列表页日期筛选
  'web': { library: 'Ionicons', name: 'link-outline' },                           // 设置页API地址配置
  'content-save': { library: 'Ionicons', name: 'save-outline' },                // （预留）保存操作
  'alert-circle': { library: 'Ionicons', name: 'alert-circle-outline' },        // （预留）警告提示
  'barcode': { library: 'Ionicons', name: 'barcode-outline' },                    // （预留）条码相关
  'home': { library: 'Ionicons', name: 'home-outline' },                          // （预留）首页
  'cart': { library: 'Ionicons', name: 'cart-outline' },                          // （预留）购物车
  'orders': { library: 'Ionicons', name: 'receipt-outline' },                     // （预留）订单
};

export default function LGIcon({ name, size = 24, color = '#000', style }: LGIconProps) {
  const entry = ICON_MAP[name] || { library: 'Ionicons', name };
  const IconComponent = ICON_COMPONENTS[entry.library];
  return <IconComponent name={entry.name} size={size} color={color} style={style} />;
}