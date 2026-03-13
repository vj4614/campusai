import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Radius } from '../theme';

import DashboardScreen from '../screens/dashboard/DashboardScreen';
import SubjectsScreen from '../screens/subjects/SubjectsScreen';
import SubjectDetailScreen from '../screens/subjects/SubjectDetailScreen';
import UploadScreen from '../screens/upload/UploadScreen';
import CalendarScreen from '../screens/calendar/CalendarScreen';
import SearchScreen from '../screens/search/SearchScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';

const Tab = createBottomTabNavigator();
const SubjectStack = createStackNavigator();
const DashboardStack = createStackNavigator();

function DashboardStackNavigator() {
  return (
    <DashboardStack.Navigator screenOptions={{ headerShown: false }}>
      <DashboardStack.Screen name="DashboardMain" component={DashboardScreen} />
      <DashboardStack.Screen name="Settings" component={SettingsScreen} />
    </DashboardStack.Navigator>
  );
}

function SubjectsStackNavigator() {
  return (
    <SubjectStack.Navigator screenOptions={{ headerShown: false }}>
      <SubjectStack.Screen name="SubjectsList" component={SubjectsScreen} />
      <SubjectStack.Screen name="SubjectDetail" component={SubjectDetailScreen} />
    </SubjectStack.Navigator>
  );
}

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarShowLabel: true,
        tabBarLabelStyle: styles.tabLabel,
        tabBarIcon: ({ focused, color }) => {
          const icons: Record<string, [string, string]> = {
            Dashboard: ['home',    'home-outline'],
            Subjects:  ['library', 'library-outline'],
            Upload:    ['add-circle', 'add-circle-outline'],
            Calendar:  ['calendar', 'calendar-outline'],
            Search:    ['search',  'search-outline'],
          };
          const [active, inactive] = icons[route.name] || ['ellipse', 'ellipse-outline'];

          if (route.name === 'Upload') {
            return (
              <View style={styles.uploadFab}>
                <Ionicons name="add" size={28} color="#fff" />
              </View>
            );
          }
          return <Ionicons name={(focused ? active : inactive) as any} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardStackNavigator} />
      <Tab.Screen name="Subjects"  component={SubjectsStackNavigator} />
      <Tab.Screen name="Upload"    component={UploadScreen} />
      <Tab.Screen name="Calendar"  component={CalendarScreen} />
      <Tab.Screen name="Search"    component={SearchScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.bgCard,
    borderTopColor: Colors.border,
    borderTopWidth: 1,
    paddingTop: 8,
    paddingBottom: 4,
    height: 64,
  },
  tabLabel: { fontSize: 10, fontWeight: '500', marginTop: 2 },
  uploadFab: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: Colors.accent,
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 18,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 10,
  },
});
