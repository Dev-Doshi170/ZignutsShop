// src/router/MainNavigator.js
import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';

import ProductList from '../screens/main/ProductList';
import ProductDetail from '../screens/main/ProductDetail';
import CartScreen from '../screens/main/CartScreen';
import OrderHistory from '../screens/main/OrderHistory';
import LoginScreen from '../screens/auth/LoginScreen';

const Tab = createBottomTabNavigator();
const RootStack = createStackNavigator();
const ProductsStack = createStackNavigator();

/* -----------------------------------
   PRODUCTS STACK — uses default header
------------------------------------ */
const ProductsStackScreen = () => (
  <ProductsStack.Navigator
    initialRouteName="ProductList"
    screenOptions={{
      headerStyle: { backgroundColor: '#0d47a1' },
      headerTintColor: '#fff',
      headerTitleStyle: { fontWeight: '700' },
    }}
  >
    <ProductsStack.Screen
      name="ProductList"
      component={ProductList}
      options={{ headerShown:false }}
    />
    <ProductsStack.Screen
      name="ProductDetail"
      component={ProductDetail}
      options={{
        headerShown:false
      }}
    />
  </ProductsStack.Navigator>
);

/* -----------------------------------
   MAIN TABS — default headers disabled
------------------------------------ */
const AppTabs = () => (
  <Tab.Navigator
    initialRouteName="Products"
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#146fba',
      tabBarLabelStyle: { fontWeight: '600' },
    }}
  >
    <Tab.Screen
      name="Products"
      component={ProductsStackScreen}
      options={{
        tabBarIcon: ({ color }) => (
          <Icon name="pricetags-outline" size={22} color={color} />
        ),
      }}
    />

    <Tab.Screen
      name="Cart"
      component={CartScreen}
      options={{
        tabBarIcon: ({ color }) => (
          <Icon name="cart-outline" size={22} color={color} />
        ),
      }}
    />

    <Tab.Screen
      name="Orders"
      component={OrderHistory}
      options={{
        tabBarIcon: ({ color }) => (
          <Icon name="receipt-outline" size={22} color={color} />
        ),
      }}
    />
  </Tab.Navigator>
);

/* -----------------------------------
   ROOT NAVIGATOR
------------------------------------ */
const MainNavigator = () => {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="AppTabs" component={AppTabs} />
      <RootStack.Screen
        name="LoginModal"
        component={LoginScreen}
        options={{ presentation: 'modal' }}
      />
    </RootStack.Navigator>
  );
};

export default MainNavigator;
