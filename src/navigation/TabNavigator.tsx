import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { LucideIcon, Home, Calendar, CheckSquare, Utensils, Menu } from 'lucide-react-native';
import { colors } from '../theme/colors';

import HomeScreen from '../screens/HomeScreen';
import ScheduleScreen from '../screens/ScheduleScreen';
import TodosScreen from '../screens/TodosScreen';
import MealsScreen from '../screens/MealsScreen';
import MoreScreen from '../screens/MoreScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.secondary,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.gray,
        },
        tabBarIcon: ({ color, size }) => {
          let IconComponent: LucideIcon;

          if (route.name === 'Home') {
            IconComponent = Home;
          } else if (route.name === 'Schedule') {
            IconComponent = Calendar;
          } else if (route.name === 'Tasks') { // Changed from Todos to Tasks for display
            IconComponent = CheckSquare;
          } else if (route.name === 'Meals') {
            IconComponent = Utensils;
          } else if (route.name === 'More') {
            IconComponent = Menu;
          } else {
            IconComponent = Home;
          }

          return <IconComponent color={color} size={size} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Schedule" component={ScheduleScreen} />
      <Tab.Screen name="Tasks" component={TodosScreen} />
      <Tab.Screen name="Meals" component={MealsScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}
