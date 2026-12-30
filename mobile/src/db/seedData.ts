import type { RiskLevel } from '../types/navigation';

export type MenstrualFlow = 'Light' | 'Normal' | 'Heavy';
export type DietaryHabit = 'Vegetarian' | 'Mixed' | 'Vegan';
export type IronIntake = 'Rarely' | 'Weekly' | 'Daily';
export type FollowUpStatus = 'Pending' | 'Scheduled' | 'Completed';
export type AccountStatus = 'Active' | 'Pending' | 'Blocked';

export interface StudentRecord {
  id: string; // UUIDv4 primary key in SQLite
  externalId: string; // Human-readable student ID e.g. "1042"
  name: string;
  age: number;
  classSection: string;
  school: string;
  guardianContact: string;
  lastPeriodDate: string;
  cycleLengthDays: number;
  periodDurationDays: number;
  flow: MenstrualFlow;
  irregularPeriods: boolean;
  menstrualSymptoms: string[];
  reportedSymptoms: string[];
  medicalHistory: string;
  hemoglobin: number | null;
  dietaryHabit: DietaryHabit;
  ironIntake: IronIntake;
  nutritionalPatterns: string;
  lifestyleNotes: string;
  riskLevel: RiskLevel;
  contributingFactors: string[];
  screenedOn: string;
}

export interface FollowUpItem {
  id: string;
  studentId: string;
  studentName: string;
  riskLevel: RiskLevel;
  action: string;
  dueDate: string;
  status: FollowUpStatus;
  notes: string[];
}

export interface HealthReportItem {
  id: string;
  title: string;
  subtitle: string;
  studentId?: string;
  riskLevel?: RiskLevel;
  createdAt: string;
  summaryText: string;
}

export interface SyncPendingItem {
  id: string;
  label: string;
  status: 'Waiting' | 'Synced';
}

export interface ManagedUser {
  id: string;
  name: string;
  email?: string;
  role: 'Teacher' | 'Healthcare Worker';
  assignment: string;
  schoolId?: string | null;
  status: AccountStatus;
}

export interface AssignedSchool {
  id: string;
  name: string;
  studentCount: number;
}

export interface KnowMoreMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  intent?: string;
  mode?: 'local' | 'online_rag' | 'offline_faq' | 'offline_fallback';
  sourceAttribution?: string;
  followUpQuestion?: string;
  isSafetyEscalation?: boolean;
  createdAt: string;
}

export const FAQ_ANSWERS: Record<string, string> = {
  'Why do periods hurt?':
    'Mild to moderate cramps happen when the uterus tightens to shed its lining. Warm compresses, gentle stretching, hydration, and rest help. Severe pain affecting daily school attendance should be checked at a clinic.',
  'Menstrual hygiene':
    'Change clean pads or cloth every 4 to 6 hours, wash gently with clean water, and wash hands before and after changing to prevent infections.',
  Nutrition:
    'Combine iron sources (leafy greens, rajma, chana, jaggery, dates) with vitamin C (amla, lemon, guava) and avoid tea/coffee right after meals.',
  'Anemia signs':
    'Common early signs include persistent tiredness, dizziness, pale inner eyelids or palms, headaches, and shortness of breath on climbing stairs.',
};
