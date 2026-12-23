import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { HomeScreen } from '../screens/HomeScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { NutritionScreen } from '../screens/NutritionScreen';
import { ProgressScreen } from '../screens/ProgressScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { WorkoutPlayerScreen } from '../screens/WorkoutPlayerScreen';
import { useTheme } from '../theme/ThemeContext';
import { WorkoutType } from '../types';

export type MainTabParamList = {
  Today: undefined;
  Exercises: undefined;
  Meals: undefined;
  Progress: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: undefined;
  WorkoutPlayer: {
    workoutType: WorkoutType;
    resume?: boolean;
  };
};

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const MainTabs: React.FC = () => {
  const { theme } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarActiveTintColor: theme.colors.primaryLight,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
        tabBarIcon: ({ color, size, focused }) => {
          let name: keyof typeof Ionicons.glyphMap = 'barbell-outline';
          if (route.name === 'Today') name = focused ? 'flash' : 'flash-outline';
          else if (route.name === 'Exercises') name = focused ? 'barbell' : 'barbell-outline';
          else if (route.name === 'Meals') name = focused ? 'nutrition' : 'nutrition-outline';
          else if (route.name === 'Progress') name = focused ? 'stats-chart' : 'stats-chart-outline';
          else if (route.name === 'Settings') name = focused ? 'options' : 'options-outline';
          return <Ionicons name={name} size={size - 1} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Today" component={HomeScreen} />
      <Tab.Screen name="Exercises" component={LibraryScreen} />
      <Tab.Screen name="Meals" component={NutritionScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  const { theme } = useTheme();
  const baseNavTheme = theme.isDark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...baseNavTheme,
    colors: {
      ...baseNavTheme.colors,
      background: theme.colors.background,
      card: theme.colors.surface,
      border: theme.colors.border,
      primary: theme.colors.primaryLight,
      text: theme.colors.text,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen
          name="WorkoutPlayer"
          component={WorkoutPlayerScreen}
          options={{
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
            gestureEnabled: false,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
