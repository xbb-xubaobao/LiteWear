import { NavigatorScreenParams } from '@react-navigation/native';

// Tab Navigator
export type MainTabParamList = {
  Sales: undefined;
  Orders: undefined;
  Products: undefined;
  Settings: undefined;
};

// Products Stack
export type ProductsStackParamList = {
  ProductList: undefined;
  ProductForm: { productId?: number; copyFromProductId?: number } | undefined;
};

// Sales Stack
export type SalesStackParamList = {
  SalesHome: undefined;
  SalesScan: { barcode?: string } | undefined;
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
