import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import TabNavigator from './TabNavigator';
import DailyTipsScreen from '../screens/DailyTipsScreen';
import MealDetailScreen from '../screens/MealDetailScreen';
import QuotesScreen from '../screens/QuotesScreen';
import ParentingLibraryScreen from '../screens/ParentingLibraryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import AboutScreen from '../screens/AboutScreen';
import GroceryListScreen from '../screens/GroceryListScreen';
import { colors } from '../theme/colors';

const Stack = createStackNavigator();

export default function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.primary,
      }}
    >
      <Stack.Screen
        name="MainTabs"
        component={TabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="DailyTips"
        component={DailyTipsScreen}
        options={{ title: 'Daily Mom Tips' }}
      />
      <Stack.Screen
        name="MealDetail"
        component={MealDetailScreen}
        options={{ title: 'Recipe Details' }}
      />
      <Stack.Screen
        name="Quotes"
        component={QuotesScreen}
        options={{ title: 'Affirmations' }}
      />
      <Stack.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
      <Stack.Screen
        name="About"
        component={AboutScreen}
        options={{ title: 'About BetterMom' }}
      />
      <Stack.Screen
        name="ParentingLibrary"
        component={ParentingLibraryScreen}
        options={{ title: 'Library' }}
      />
      <Stack.Screen
        name="GroceryList"
        component={GroceryListScreen}
        options={{ title: 'Grocery List' }}
      />
    </Stack.Navigator>
  );
}
