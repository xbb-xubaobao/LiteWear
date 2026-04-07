import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { IconButton } from 'react-native-paper';

import { useAppConfig } from '../config/ConfigProvider';
import type {
  RootStackParamList,
  MainTabParamList,
  SalesStackParamList,
  OrdersStackParamList,
} from './types';

// Sales screens
import HomeScreen from '../screens/sales/HomeScreen';
import ScanScreen from '../screens/sales/ScanScreen';
import CheckoutScreen from '../screens/sales/CheckoutScreen';

// Order screens
import OrderListScreen from '../screens/orders/OrderListScreen';
import OrderDetailScreen from '../screens/orders/OrderDetailScreen';

// Settings screen
import SettingsScreen from '../screens/settings/SettingsScreen';

// Setup screen
import SetupScreen from '../screens/setup/SetupScreen';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();
const SalesStack = createNativeStackNavigator<SalesStackParamList>();
const OrdersStack = createNativeStackNavigator<OrdersStackParamList>();
const SettingsStack = createNativeStackNavigator();

function SalesTabNavigator() {
  return (
    <SalesStack.Navigator screenOptions={{ headerShown: false }}>
      <SalesStack.Screen name="SalesHome" component={HomeScreen} />
      <SalesStack.Screen name="Scan" component={ScanScreen} />
      <SalesStack.Screen name="Checkout" component={CheckoutScreen} />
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

function SettingsTabNavigator() {
  return (
    <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
      <SettingsStack.Screen name="Settings" component={SettingsScreen} />
    </SettingsStack.Navigator>
  );
}

function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#1976D2',
        tabBarInactiveTintColor: '#9E9E9E',
        tabBarLabelStyle: { fontSize: 12 },
        tabBarStyle: { paddingBottom: 4, height: 60 },
      }}
    >
      <Tab.Screen
        name="Sales"
        component={SalesTabNavigator}
        options={{
          tabBarLabel: '销售',
          tabBarIcon: ({ color, size }) => (
            <IconButton icon="cash-register" size={size} iconColor={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Orders"
        component={OrdersTabNavigator}
        options={{
          tabBarLabel: '订单',
          tabBarIcon: ({ color, size }) => (
            <IconButton icon="file-document-outline" size={size} iconColor={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsTabNavigator}
        options={{
          tabBarLabel: '设置',
          tabBarIcon: ({ color, size }) => (
            <IconButton icon="cog" size={size} iconColor={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { isFirstLaunch } = useAppConfig();

  return (
    <NavigationContainer>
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
