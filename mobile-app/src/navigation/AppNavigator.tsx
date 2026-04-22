import React from 'react';
import { View, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { IconButton, Text } from 'react-native-paper';

import { useAppConfig } from '../config/ConfigProvider';
import { LGColors, LGRadius, LGShadows } from '../theme/liquidGlass';
import type {
  RootStackParamList,
  MainTabParamList,
  SalesStackParamList,
  OrdersStackParamList,
  ProductsStackParamList,
} from './types';

import HomeScreen from '../screens/sales/HomeScreen';
import ScanScreen from '../screens/sales/ScanScreen';
import OrderListScreen from '../screens/orders/OrderListScreen';
import OrderDetailScreen from '../screens/orders/OrderDetailScreen';
import ProductListScreen from '../screens/products/ProductListScreen';
import ProductFormScreen from '../screens/products/ProductFormScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import SetupScreen from '../screens/setup/SetupScreen';

const LGNavTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: LGColors.primary,
    background: LGColors.bgBase,
    card: LGColors.bgCardSolid,
    text: LGColors.textPrimary,
    border: LGColors.border,
    notification: LGColors.primary,
  },
};

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const SalesStack = createNativeStackNavigator<SalesStackParamList>();
const OrdersStack = createNativeStackNavigator<OrdersStackParamList>();
const ProductsStack = createNativeStackNavigator<ProductsStackParamList>();
const SettingsStack = createNativeStackNavigator();

function SalesTabNavigator() {
  return (
    <SalesStack.Navigator screenOptions={{ headerShown: false }}>
      <SalesStack.Screen name="SalesHome" component={HomeScreen} />
      <SalesStack.Screen name="SalesScan" component={ScanScreen} />
    </SalesStack.Navigator>
  );
}

function OrdersTabNavigator() {
  return (
    <OrdersStack.Navigator screenOptions={{ headerShown: false }}>
      <OrdersStack.Screen name="OrderList" component={OrderListScreen} />
      <OrdersStack.Screen name="OrderDetail" component={OrderDetailScreen} />
    </OrdersStack.Navigator>
  );
}

function ProductsTabNavigator() {
  return (
    <ProductsStack.Navigator screenOptions={{ headerShown: false }}>
      <ProductsStack.Screen name="ProductList" component={ProductListScreen} />
      <ProductsStack.Screen name="ProductForm" component={ProductFormScreen} />
    </ProductsStack.Navigator>
  );
}

function SettingsTabNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="Settings" component={SettingsScreen} />
    </SettingsStack.Navigator>
  );
}

function TabIcon({ name, color, focused }: { name: string; color: string; focused: boolean }) {
  return (
    <View style={[styles.tabIconContainer, focused && styles.tabIconActive]}>
      <IconButton icon={name} size={22} iconColor={color} style={styles.tabIconButton} />
      {focused && <View style={styles.tabDot} />}
    </View>
  );
}

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: LGColors.primary,
        tabBarInactiveTintColor: LGColors.tabBarInactive,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          letterSpacing: 0.3,
        },
        tabBarStyle: {
          backgroundColor: LGColors.tabBarBg,
          borderTopColor: LGColors.tabBarBorder,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 4,
          height: 64,
          ...LGShadows.tab,
        },
        tabBarLabel: undefined,
      }}
    >
      <Tab.Screen
        name="Sales"
        component={SalesTabNavigator}
        options={{
          tabBarLabel: ({ color, focused }) => (
            <Text style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}>销售</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="cash-register" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersTabNavigator}
        options={{
          tabBarLabel: ({ color, focused }) => (
            <Text style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}>订单</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="file-document-outline" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Products"
        component={ProductsTabNavigator}
        options={{
          tabBarLabel: ({ color, focused }) => (
            <Text style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}>商品</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="tshirt-crew-outline" color={color} focused={focused} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsTabNavigator}
        options={{
          tabBarLabel: ({ color, focused }) => (
            <Text style={[styles.tabLabel, { color }, focused && styles.tabLabelActive]}>设置</Text>
          ),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="cog" color={color} focused={focused} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isFirstLaunch } = useAppConfig();

  return (
    <NavigationContainer theme={LGNavTheme}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {isFirstLaunch ? (
          <RootStack.Screen name="Setup" component={SetupScreen} />
        ) : (
          <RootStack.Screen name="Main" component={MainTabNavigator} />
        )}
      </RootStack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabIconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  tabIconActive: {},
  tabIconButton: {
    margin: 0,
    padding: 0,
  },
  tabDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: LGColors.primary,
    marginTop: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  tabLabelActive: {
    fontWeight: '800',
  },
});
