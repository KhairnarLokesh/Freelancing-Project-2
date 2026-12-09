export type SupportedLanguage = 'en' | 'hi' | 'mr';
export type UserRole = 'teacher' | 'healthcare_worker' | 'student' | 'admin';
export type RegisterableRole = 'teacher' | 'healthcare_worker';
export type RiskLevel = 'Low' | 'Medium' | 'High';

export type RootStackParamList = {
  Splash: undefined;
  LanguageSelection: undefined;
  Welcome: undefined;
  LoginRoleSelection: undefined;
  Login: { role?: UserRole } | undefined;
  RoleSelection: undefined;
  TeacherRegistration: undefined;
  HealthcareRegistration: undefined;
  StudentRegistration: undefined;
  PendingApproval: {
    uid: string;
    email: string;
    role: 'teacher' | 'healthcare_worker';
    offlineCreated?: boolean;
  };
  StudentPreInfoDuration: undefined;
  StudentPreInfoCycleLength: undefined;
  StudentPreInfoLastPeriod: undefined;
  StudentPreInfoComplete: undefined;

  // Role-based Bottom Tab Navigators
  TeacherTabs: undefined;
  StudentTabs: undefined;
  HealthcareTabs: undefined;
  AdminTabs: undefined;

  // Teacher 4-step student intake wizard (Screens 11-14)
  AddStudentInfo: undefined;
  AddStudentMenstrual: undefined;
  AddStudentHealth: undefined;
  AddStudentNutrition: undefined;

  // Shared detail & tool screens (Screens 10, 15-23, 25, 27-30)
  ManageStudents: { initialRisk?: RiskLevel | 'All'; schoolFilter?: string } | undefined;
  StudentHealthRecord: { studentId: string };
  MenstrualTracking: undefined;
  AIRiskAssessment: { studentId: string };
  Recommendations: { studentId?: string; riskLevel?: RiskLevel } | undefined;
  FollowUpManagement: undefined;
  HealthReports: undefined;
  ReportPreview: { reportId: string };
  KnowMoreAssistant: undefined;
  SynchronizationStatus: undefined;
  SettingsScreen: undefined;
  MyRiskAssessment: undefined;
  RecordPeriod: undefined;
  SymptomTracker: undefined;
  HighRiskStudents: undefined;
  HealthAnalytics: undefined;
  UserManagement: undefined;
};
