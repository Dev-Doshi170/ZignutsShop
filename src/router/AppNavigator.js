
import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import MainNavigator from './MainNavigator';
import AuthNavigator from './AuthNavigator';
import { navigationRef } from './NavigationService';
import Color from '../constants/colors';

const RootStack = createNativeStackNavigator();

const AppNavigator = () => {
  const { isLoggedIn } = useSelector((state) => state.isLoggedInSlice);

  return (
    <NavigationContainer ref={navigationRef}>
      <RootStack.Navigator
        initialRouteName="Main"
        screenOptions={{ headerShown: false }}
      >
        {/* Main app — always accessible */}
        <RootStack.Screen name="Main" component={MainNavigator} />

        {/* Auth screens (Login, Register) */}
        <RootStack.Screen
          name="Auth"
          component={AuthNavigator}
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
