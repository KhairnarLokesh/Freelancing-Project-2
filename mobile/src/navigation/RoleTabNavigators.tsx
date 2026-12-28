import React from 'react';
import {
  createBottomTabNavigator,
  type BottomTabNavigationOptions,
} from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Activity,
  BarChart3,
  ClipboardList,
  FileText,
  Home,
  Lightbulb,
  Settings,
  Users,
} from 'lucide-react-native';
import { colors } from '../theme/tokens';
import { TeacherDashboardScreen } from '../screens/teacher/TeacherDashboardScreen';
import { ManageStudentsScreen } from '../screens/teacher/ManageStudentsScreen';
import { HealthReportsScreen } from '../screens/clinical/HealthReportsScreen';
import { SettingsScreen } from '../screens/clinical/SettingsScreen';
import { StudentDashboardScreen } from '../screens/student/StudentDashboardScreen';
import { MyRiskAssessmentScreen } from '../screens/student/MyRiskAssessmentScreen';
import { KnowMoreAssistantScreen } from '../screens/clinical/KnowMoreAssistantScreen';
import { HealthcareDashboardScreen } from '../screens/healthcare/HealthcareDashboardScreen';
import { HighRiskStudentsScreen } from '../screens/healthcare/HighRiskStudentsScreen';
import { HealthAnalyticsScreen } from '../screens/healthcare/HealthAnalyticsScreen';
import { AdminDashboardScreen } from '../screens/admin/AdminDashboardScreen';
import { UserManagementScreen } from '../screens/admin/UserManagementScreen';

const Tab = createBottomTabNavigator();

function useSharedTabScreenOptions(): BottomTabNavigationOptions {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 6);
  return {
    headerShown: false,
    tabBarHideOnKeyboard: true,
    tabBarActiveTintColor: colors.primary,
    tabBarInactiveTintColor: colors.textSecondary,
    tabBarStyle: {
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      height: 54 + bottomInset,
      paddingBottom: bottomInset,
      paddingTop: 6,
    },
    tabBarLabelStyle: {
      fontSize: 11,
      fontWeight: '700',
    },
  };
}

export const TeacherTabs: React.FC = () => (
  <Tab.Navigator screenOptions={useSharedTabScreenOptions()}>
    <Tab.Screen
      name="TeacherHome"
      component={TeacherDashboardScreen}
      options={{
        tabBarLabel: 'Home',
        tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="TeacherStudents"
      component={ManageStudentsScreen}
      options={{
        tabBarLabel: 'Students',
        tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="TeacherReports"
      component={HealthReportsScreen}
      options={{
        tabBarLabel: 'Reports',
        tabBarIcon: ({ color, size }) => <FileText size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="TeacherSettings"
      component={SettingsScreen}
      options={{
        tabBarLabel: 'Settings',
        tabBarIcon: ({ color, size }) => <Settings size={size} color={color} />,
      }}
    />
  </Tab.Navigator>
);

export const StudentTabs: React.FC = () => (
  <Tab.Navigator screenOptions={useSharedTabScreenOptions()}>
    <Tab.Screen
      name="StudentHome"
      component={StudentDashboardScreen}
      options={{
        tabBarLabel: 'Home',
        tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="StudentRisk"
      component={MyRiskAssessmentScreen}
      options={{
        tabBarLabel: 'Risk',
        tabBarIcon: ({ color, size }) => <Activity size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="StudentTips"
      component={KnowMoreAssistantScreen}
      options={{
        tabBarLabel: 'Tips',
        tabBarIcon: ({ color, size }) => <Lightbulb size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="StudentReports"
      component={HealthReportsScreen}
      options={{
        tabBarLabel: 'Reports',
        tabBarIcon: ({ color, size }) => <FileText size={size} color={color} />,
      }}
    />
  </Tab.Navigator>
);

export const HealthcareTabs: React.FC = () => (
  <Tab.Navigator screenOptions={useSharedTabScreenOptions()}>
    <Tab.Screen
      name="HealthcareHome"
      component={HealthcareDashboardScreen}
      options={{
        tabBarLabel: 'Home',
        tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="HealthcareCases"
      component={HighRiskStudentsScreen}
      options={{
        tabBarLabel: 'Cases',
        tabBarIcon: ({ color, size }) => (
          <ClipboardList size={size} color={color} />
        ),
      }}
    />
    <Tab.Screen
      name="HealthcareAnalytics"
      component={HealthAnalyticsScreen}
      options={{
        tabBarLabel: 'Analytics',
        tabBarIcon: ({ color, size }) => (
          <BarChart3 size={size} color={color} />
        ),
      }}
    />
    <Tab.Screen
      name="HealthcareSettings"
      component={SettingsScreen}
      options={{
        tabBarLabel: 'Settings',
        tabBarIcon: ({ color, size }) => <Settings size={size} color={color} />,
      }}
    />
  </Tab.Navigator>
);

export const AdminTabs: React.FC = () => (
  <Tab.Navigator screenOptions={useSharedTabScreenOptions()}>
    <Tab.Screen
      name="AdminHome"
      component={AdminDashboardScreen}
      options={{
        tabBarLabel: 'Home',
        tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="AdminUsers"
      component={UserManagementScreen}
      options={{
        tabBarLabel: 'Users',
        tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="AdminReports"
      component={HealthReportsScreen}
      options={{
        tabBarLabel: 'Reports',
        tabBarIcon: ({ color, size }) => <FileText size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="AdminSettings"
      component={SettingsScreen}
      options={{
        tabBarLabel: 'Settings',
        tabBarIcon: ({ color, size }) => <Settings size={size} color={color} />,
      }}
    />
  </Tab.Navigator>
);
