import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Inter_900Black } from '@expo-google-fonts/inter';
import {
  Lora_400Regular,
  Lora_600SemiBold,
  Lora_400Regular_Italic
} from '@expo-google-fonts/lora';
import {
  LoginScreen,
  DashboardScreen,
  TasksScreen,
  TaskDetailScreen,
  TimeTrackingScreen,
  RulebookScreen,
  CoreProjectDetailScreen,
  StatsScreen,
  AddRuleScreen,
  AddTaskScreen,
  TeamMemberDetailsScreen
} from './src/screens';
import { authService } from './src/services/AuthService';
import { Colors } from './src/constants/theme';
import { BottomTabBar } from './src/navigation/BottomTabBar';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Task Stack Navigator (for Tasks tab with detail screen)
function TaskStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="TasksList" component={TasksScreen} />
      {/* AddTask moved to RootStack to hide tab bar */}
      <Stack.Screen
        name="TaskDetail"
        component={TaskDetailScreen}
        options={{ headerShown: true, title: 'Task Details' }}
      />
      <Stack.Screen
        name="CoreProjectDetail"
        component={CoreProjectDetailScreen}
        options={{ headerShown: true, title: 'Core Project' }}
      />
    </Stack.Navigator>
  );
}

// Dashboard Stack (Dashboard -> Core Project Detail -> Task Detail)
function DashboardStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardList" component={DashboardScreen} />
      <Stack.Screen
        name="CoreProjectDetail"
        component={CoreProjectDetailScreen}
        options={{ headerShown: true, title: 'Core Project' }}
      />
      <Stack.Screen
        name="TeamMemberDetails"
        component={TeamMemberDetailsScreen}
        options={{ headerShown: false }}
      />
      {/* AddTask moved to RootStack to hide tab bar */}
      <Stack.Screen
        name="TaskDetail"
        component={TaskDetailScreen}
        options={{ headerShown: true, title: 'Task Details' }}
      />
    </Stack.Navigator>
  );
}

// Rulebook Stack (Rulebook list -> Add Rule screen)
function RulebookStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="RulebookList" component={RulebookScreen} />
      <Stack.Screen
        name="AddRule"
        component={AddRuleScreen}
        options={{ headerShown: true, title: 'Add Rule' }}
      />
    </Stack.Navigator>
  );
}

// Main App with Bottom Tabs
function MainApp() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      initialRouteName="Time"
      tabBar={(props) => <BottomTabBar {...props} />}
      screenOptions={{
        tabBarActiveTintColor: Colors.spaceTextBright,
        tabBarInactiveTintColor: Colors.spaceTextMuted,
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardStackNavigator}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, focused, size = 24 }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Tasks"
        component={TaskStackNavigator}
        options={{
          tabBarLabel: 'Tasks',
          tabBarIcon: ({ color, focused, size = 24 }) => (
            <Ionicons name={focused ? 'checkmark-circle' : 'checkmark-circle-outline'} size={size} color={color} />
          ),
          headerShown: false,
        }}
      />
      <Tab.Screen
        name="Time"
        component={TimeTrackingScreen}
        options={{
          tabBarLabel: 'Time',
          tabBarIcon: ({ color, focused, size = 24 }) => (
            <Ionicons name={focused ? 'time' : 'time-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Stats"
        component={StatsScreen}
        options={{
          tabBarLabel: 'Stats',
          tabBarIcon: ({ color, focused, size = 24 }) => (
            <Ionicons name={focused ? 'stats-chart' : 'stats-chart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Rulebook"
        component={RulebookStackNavigator}
        options={{
          tabBarLabel: 'Rulebook',
          tabBarIcon: ({ color, focused, size = 24 }) => (
            <Ionicons name={focused ? 'book' : 'book-outline'} size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const RootStack = createNativeStackNavigator();

function RootNavigator() {
  return (
    <RootStack.Navigator screenOptions={{ headerShown: false }}>
      <RootStack.Screen name="MainTabs" component={MainApp} />
      <RootStack.Screen
        name="AddTask"
        component={AddTaskScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
    </RootStack.Navigator>
  );
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Load custom fonts
  const [fontsLoaded] = useFonts({
    Inter_900Black,
    Lora_400Regular,
    Lora_600SemiBold,
    Lora_400Regular_Italic,
  });

  // Try to restore session on app start
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const user = await authService.restoreSession();
        setIsAuthenticated(!!user);
      } catch (error) {
        console.error('Failed to restore session:', error);
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
  };

  if (isLoading || !fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primaryPurple} />
        <StatusBar style="light" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <LoginScreen onLoginSuccess={handleLoginSuccess} />
        <StatusBar style="light" />
      </>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <RootNavigator />
        <StatusBar style="light" />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.spaceBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
