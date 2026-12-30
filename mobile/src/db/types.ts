import uuid from 'react-native-uuid';

export type SyncStatus = 'pending' | 'synced' | 'error';

export function generateUuidV4(): string {
  return String(uuid.v4());
}

export function nowIsoUtc(): string {
  return new Date().toISOString();
}

export interface SQLiteRunResultLike {
  changes: number;
  lastInsertRowId: number;
}

/**
 * Minimal async SQLite interface matching Expo's SQLiteDatabase and testable
 * against an in-memory SQLite adapter in Jest.
 */
export interface SQLiteAdapter {
  execAsync(source: string): Promise<void>;
  runAsync(
    source: string,
    ...params: unknown[]
  ): Promise<SQLiteRunResultLike>;
  getFirstAsync<T>(source: string, ...params: unknown[]): Promise<T | null>;
  getAllAsync<T>(source: string, ...params: unknown[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
  closeAsync(): Promise<void>;
}

export interface UserSessionRow {
  id: string;
  uid: string;
  identifier: string;
  role: string;
  school_id: string | null;
  status: string;
  offline_pin_hash: string | null;
  updated_at: string;
}

export interface MenstrualBaselineRow {
  id: string;
  student_id: string;
  menarche_started: number; // 0 | 1
  period_duration_days: number | null;
  period_duration_is_default: number; // 0 | 1
  cycle_length_days: number | null;
  cycle_length_is_default: number; // 0 | 1
  lmp_date: string | null;
  lmp_unknown: number; // 0 | 1
  flow: string | null;
  irregular_periods: number; // 0 | 1
  menstrual_symptoms_json: string | null;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface SyncOutboxRow {
  id: string;
  entity_type: string;
  entity_id: string;
  operation: 'upsert' | 'insert' | 'update';
  payload_json: string;
  sync_status: SyncStatus;
  attempts: number;
  last_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details_json: string | null;
  created_at: string;
}

export interface PeriodLogRow {
  id: string;
  student_id: string;
  start_date: string;
  duration_days: number;
  flow: 'Light' | 'Normal' | 'Heavy';
  pad_every_2hrs: number; // 0 | 1
  large_clots: number; // 0 | 1
  sudden_flooding: number; // 0 | 1
  missed_90_days: number; // 0 | 1
  missed_school_days: number; // 0 | 1 | 2+
  notes: string | null;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface SymptomLogRow {
  id: string;
  student_id: string;
  log_date: string;
  symptoms_json: string;
  cramps_severity: 'None' | 'Mild' | 'Moderate' | 'Severe';
  iron_rich_food_today: 'Daily' | 'Weekly' | 'Rarely';
  tea_after_meals: number; // 0 | 1
  hemoglobin: number | null;
  doctor_suggestion: string;
  created_at: string;
  updated_at: string;
  sync_status: SyncStatus;
}

export interface StudentScreeningHistoryRow {
  id: string;
  student_id: string;
  risk_level: 'Low' | 'Medium' | 'High';
  contributing_factors: string[];
  hemoglobin: number | null;
  screened_on: string;
  updated_at: string;
}

export interface LocalAccountRow {
  uid: string;
  auth_email: string;
  username: string | null;
  phone_normalized: string | null;
  external_id: string | null;
  full_name: string;
  role: string;
  school_id: string | null;
  school_name: string | null;
  status: string;
  offline_pin_hash: string | null;
  student_record_id: string | null;
  pending_firebase_provision: number; // 0 | 1
  updated_at: string;
}

export interface KnowMoreChatRow {
  id: string;
  owner_uid: string;
  sender: 'user' | 'assistant';
  message_text: string;
  intent: string | null;
  response_mode: string | null;
  source_attribution: string | null;
  follow_up_question: string | null;
  is_safety_escalation: number; // 0 | 1
  created_at: string;
}

export interface KnowMoreFaqRow {
  id: string;
  category: string;
  language: string;
  question: string;
  answer: string;
  follow_up: string | null;
  keywords_json: string;
  source_label: string;
  is_urgent: number; // 0 | 1
  updated_at: string;
}
