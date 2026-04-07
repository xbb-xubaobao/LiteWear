import { NavigatorScreenParams } from '@react-navigation/native';

// Tab Navigator
export type MainTabParamList = {
  Sales: undefined;
  Orders: undefined;
  Settings: undefined;
};

// Sales Stack
export type SalesStackParamList = {
  SalesHome: undefined;
  Scan: { barcode?: string } | undefined;
  Checkout: undefined;
};

// Orders Stack
export type OrdersStackParamList = {
  OrderList: undefined;
  OrderDetail: { orderId: number };
};

// Settings Stack
export type SettingsStackParamList = {
  Settings: undefined;
};

// Root Stack
export type RootStackParamList = {
  Main: NavigatorScreenParams<MainTabParamList>;
  Setup: undefined;
  OrderDetail: { orderId: number };
};
