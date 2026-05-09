import React from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import {
  AntDesign,
  Entypo,
  EvilIcons,
  Feather,
  FontAwesome,
  FontAwesome5,
  FontAwesome6,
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
  | 'FontAwesome6'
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
  FontAwesome6,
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
  'cash-register': { library: 'Entypo', name: 'shopping-cart' },
  'file-document': { library: 'Ionicons', name: 'gift-sharp' },
  'tshirt-crew': { library: 'Ionicons', name: 'shirt' },
  'settings': { library: 'Ionicons', name: 'settings' },

  // 操作图标
  'barcode-scan': { library: 'Ionicons', name: 'barcode-outline' },
  'tag': { library: 'Entypo', name: 'price-tag' },
  'check-circle': { library: 'Ionicons', name: 'checkmark-circle' },
  'plus-circle': { library: 'AntDesign', name: 'skin' },
  'add-circle': { library: 'Ionicons', name: 'add-circle-sharp' },
  'magnify': { library: 'Ionicons', name: 'search' },
  'content-copy': { library: 'MaterialIcons', name: 'content-copy' },
  'delete-outline': { library: 'Octicons', name: 'trash' },
  'delete': { library: 'Ionicons', name: 'trash' },
  'minus': { library: 'Ionicons', name: 'remove' },
  'plus': { library: 'Ionicons', name: 'add' },
  'keyboard': { library: 'MaterialCommunityIcons', name: 'keyboard' },
  'cart-plus': { library: 'MaterialIcons', name: 'add-shopping-cart' },
  'cart-plus-empty': { library: 'FontAwesome5', name: 'cart-plus' },
  'cart-check': { library: 'MaterialIcons', name: 'add-shopping-cart' },
  'close': { library: 'Ionicons', name: 'close' },
  'close-circle': { library: 'Ionicons', name: 'close-circle' },
  'arrow-left': { library: 'Ionicons', name: 'arrow-back' },
  'pencil': { library: 'Ionicons', name: 'pencil' },
  'sync': { library: 'Ionicons', name: 'refresh' },
  'clock-outline': { library: 'Ionicons', name: 'time-outline' },
  'information': { library: 'Ionicons', name: 'information-circle-outline' },
  'cellphone': { library: 'Ionicons', name: 'phone-portrait-outline' },
  'calendar': { library: 'Ionicons', name: 'calendar-outline' },
  'web': { library: 'Ionicons', name: 'link-outline' },
  'content-save': { library: 'Ionicons', name: 'save-outline' },
  'alert-circle': { library: 'Ionicons', name: 'alert-circle-outline' },
  'barcode': { library: 'Ionicons', name: 'barcode-outline' },
  'home': { library: 'Ionicons', name: 'home-outline' },
  'cart': { library: 'Ionicons', name: 'cart-outline' },
  'orders': { library: 'Ionicons', name: 'receipt-outline' },

  // 订单卡片增强图标
  'receipt': { library: 'FontAwesome5', name: 'receipt' },
  'wallet': { library: 'MaterialCommunityIcons', name: 'wallet' },
  'package': { library: 'Ionicons', name: 'cube-outline' },
  'phone': { library: 'Ionicons', name: 'call-outline' },
  'location': { library: 'Ionicons', name: 'location-outline' },
  'person': { library: 'Ionicons', name: 'person-outline' },
  'card': { library: 'MaterialCommunityIcons', name: 'credit-card-outline' },
  'money': { library: 'FontAwesome5', name: 'money-bill-wave' },
  'discount': { library: 'MaterialCommunityIcons', name: 'tag-outline' },
  'chevron-right': { library: 'Ionicons', name: 'chevron-forward' },
  'check': { library: 'Ionicons', name: 'checkmark' },
  'warning': { library: 'Ionicons', name: 'warning-outline' },
  'cloud': { library: 'Ionicons', name: 'cloud-outline' },
  'cloud-done': { library: 'Ionicons', name: 'cloud-done-outline' },
  'cloud-pending': { library: 'Ionicons', name: 'cloud-outline' },

  // 订单详情页图标
  'receipt-long': { library: 'MaterialCommunityIcons', name: 'receipt-text-outline' },
  'price-change': { library: 'MaterialCommunityIcons', name: 'currency-usd' },
  'currency-yuan': { library: 'MaterialCommunityIcons', name: 'currency-cny' },
  'shopping-bag': { library: 'Ionicons', name: 'bag-handle-outline' },
  'calendar-clock': { library: 'MaterialCommunityIcons', name: 'calendar-clock' },
  'user': { library: 'Ionicons', name: 'person-outline' },
  'payment': { library: 'MaterialCommunityIcons', name: 'credit-card-check-outline' },
  'clipboard-check': { library: 'MaterialCommunityIcons', name: 'clipboard-check-outline' },
  'discount-tag': { library: 'MaterialCommunityIcons', name: 'tag-heart-outline' },
  'hash': { library: 'Feather', name: 'hash' },
  'tshirt': { library: 'FontAwesome6', name: 'shirt' },
  'undo': { library: 'Octicons', name: 'trash' },
};

export default function LGIcon({ name, size = 24, color = '#000', style }: LGIconProps) {
  const entry = ICON_MAP[name] || { library: 'Ionicons', name };
  const IconComponent = ICON_COMPONENTS[entry.library];
  return <IconComponent name={entry.name} size={size} color={color} style={style} />;
}