import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { SplashScreen } from '../screens/SplashScreen';
import { LanguageSelectionScreen } from '../screens/LanguageSelectionScreen';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { LoginRoleSelectionScreen } from '../screens/LoginRoleSelectionScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RoleSelectionScreen } from '../screens/RoleSelectionScreen';
import { TeacherRegistrationScreen } from '../screens/TeacherRegistrationScreen';
import { HealthcareRegistrationScreen } from '../screens/HealthcareRegistrationScreen';
import { StudentRegistrationScreen } from '../screens/StudentRegistrationScreen';
import { PendingApprovalScreen } from '../screens/PendingApprovalScreen';
import { PeriodDurationScreen } from '../screens/preinfo/PeriodDurationScreen';
import { CycleLengthScreen } from '../screens/preinfo/CycleLengthScreen';
import { LastPeriodDateScreen } from '../screens/preinfo/LastPeriodDateScreen';
import { PreInfoCompleteScreen } from '../screens/preinfo/PreInfoCompleteScreen';
import {
  AdminTabs,
  HealthcareTabs,
  StudentTabs,
  TeacherTabs,
} from './RoleTabNavigators';
import { ManageStudentsScreen } from '../screens/teacher/ManageStudentsScreen';
import { AddStudentInfoScreen } from '../screens/teacher/AddStudentInfoScreen';
import { AddStudentMenstrualScreen } from '../screens/teacher/AddStudentMenstrualScreen';
import { AddStudentHealthScreen } from '../screens/teacher/AddStudentHealthScreen';
import { AddStudentNutritionScreen } from '../screens/teacher/AddStudentNutritionScreen';
import { StudentHealthRecordScreen } from '../screens/teacher/StudentHealthRecordScreen';
import { MenstrualTrackingScreen } from '../screens/teacher/MenstrualTrackingScreen';
import { AIRiskAssessmentScreen } from '../screens/clinical/AIRiskAssessmentScreen';
import { RecommendationsScreen } from '../screens/clinical/RecommendationsScreen';
import { FollowUpManagementScreen } from '../screens/clinical/FollowUpManagementScreen';
import { HealthReportsScreen } from '../screens/clinical/HealthReportsScreen';
import { ReportPreviewScreen } from '../screens/clinical/ReportPreviewScreen';
import { KnowMoreAssistantScreen } from '../screens/clinical/KnowMoreAssistantScreen';
import { SynchronizationStatusScreen } from '../screens/clinical/SynchronizationStatusScreen';
import { SettingsScreen } from '../screens/clinical/SettingsScreen';
import { MyRiskAssessmentScreen } from '../screens/student/MyRiskAssessmentScreen';
import { RecordPeriodScreen } from '../screens/student/RecordPeriodScreen';
import { SymptomTrackerScreen } from '../screens/student/SymptomTrackerScreen';
import { HighRiskStudentsScreen } from '../screens/healthcare/HighRiskStudentsScreen';
import { HealthAnalyticsScreen } from '../screens/healthcare/HealthAnalyticsScreen';
import { UserManagementScreen } from '../screens/admin/UserManagementScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Splash"
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* Entry & Auth (1-8) */}
        <Stack.Screen name="Splash" component={SplashScreen} />
        <Stack.Screen
          name="LanguageSelection"
          component={LanguageSelectionScreen}
        />
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen
          name="LoginRoleSelection"
          component={LoginRoleSelectionScreen}
        />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
        <Stack.Screen
          name="TeacherRegistration"
          component={TeacherRegistrationScreen}
        />
        <Stack.Screen
          name="HealthcareRegistration"
          component={HealthcareRegistrationScreen}
        />
        <Stack.Screen
          name="StudentRegistration"
          component={StudentRegistrationScreen}
        />
        <Stack.Screen
          name="PendingApproval"
          component={PendingApprovalScreen}
        />

        {/* Student-Only Pre-Info Onboarding (P1-P4) */}
        <Stack.Screen
          name="StudentPreInfoDuration"
          component={PeriodDurationScreen}
        />
        <Stack.Screen
          name="StudentPreInfoCycleLength"
          component={CycleLengthScreen}
        />
        <Stack.Screen
          name="StudentPreInfoLastPeriod"
          component={LastPeriodDateScreen}
        />
        <Stack.Screen
          name="StudentPreInfoComplete"
          component={PreInfoCompleteScreen}
        />

        {/* Role Bottom Tab Dashboards (9, 24, 26, 29) */}
        <Stack.Screen name="TeacherTabs" component={TeacherTabs} />
        <Stack.Screen name="StudentTabs" component={StudentTabs} />
        <Stack.Screen name="HealthcareTabs" component={HealthcareTabs} />
        <Stack.Screen name="AdminTabs" component={AdminTabs} />

        {/* Teacher Student Intake & Tracking (10-16) */}
        <Stack.Screen name="ManageStudents" component={ManageStudentsScreen} />
        <Stack.Screen name="AddStudentInfo" component={AddStudentInfoScreen} />
        <Stack.Screen
          name="AddStudentMenstrual"
          component={AddStudentMenstrualScreen}
        />
        <Stack.Screen
          name="AddStudentHealth"
          component={AddStudentHealthScreen}
        />
        <Stack.Screen
          name="AddStudentNutrition"
          component={AddStudentNutritionScreen}
        />
        <Stack.Screen
          name="StudentHealthRecord"
          component={StudentHealthRecordScreen}
        />
        <Stack.Screen
          name="MenstrualTracking"
          component={MenstrualTrackingScreen}
        />

        {/* Risk, Follow-up & Tools (17-23) */}
        <Stack.Screen
          name="AIRiskAssessment"
          component={AIRiskAssessmentScreen}
        />
        <Stack.Screen
          name="Recommendations"
          component={RecommendationsScreen}
        />
        <Stack.Screen
          name="FollowUpManagement"
          component={FollowUpManagementScreen}
        />
        <Stack.Screen name="HealthReports" component={HealthReportsScreen} />
        <Stack.Screen name="ReportPreview" component={ReportPreviewScreen} />
        <Stack.Screen
          name="KnowMoreAssistant"
          component={KnowMoreAssistantScreen}
        />
        <Stack.Screen
          name="SynchronizationStatus"
          component={SynchronizationStatusScreen}
        />
        <Stack.Screen name="SettingsScreen" component={SettingsScreen} />

        {/* Student, Healthcare & Admin Detail Screens (25, 27, 28, 30) */}
        <Stack.Screen
          name="MyRiskAssessment"
          component={MyRiskAssessmentScreen}
        />
        <Stack.Screen name="RecordPeriod" component={RecordPeriodScreen} />
        <Stack.Screen
          name="SymptomTracker"
          component={SymptomTrackerScreen}
        />
        <Stack.Screen
          name="HighRiskStudents"
          component={HighRiskStudentsScreen}
        />
        <Stack.Screen
          name="HealthAnalytics"
          component={HealthAnalyticsScreen}
        />
        <Stack.Screen name="UserManagement" component={UserManagementScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
