import type { SQLiteAdapter } from './types';

export const LATEST_SCHEMA_VERSION = 6;

const SCHEMA_V1_SQL = `
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS user_session (
  id TEXT PRIMARY KEY NOT NULL,
  uid TEXT NOT NULL,
  identifier TEXT NOT NULL,
  role TEXT NOT NULL,
  school_id TEXT,
  status TEXT NOT NULL,
  offline_pin_hash TEXT,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY NOT NULL,
  external_id TEXT,
  full_name TEXT NOT NULL,
  age INTEGER NOT NULL,
  class_section TEXT NOT NULL,
  school_name TEXT NOT NULL,
  guardian_contact TEXT,
  created_by TEXT,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS menstrual_baselines (
  id TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL,
  menarche_started INTEGER NOT NULL,
  period_duration_days INTEGER,
  period_duration_is_default INTEGER NOT NULL DEFAULT 0,
  cycle_length_days INTEGER,
  cycle_length_is_default INTEGER NOT NULL DEFAULT 0,
  lmp_date TEXT,
  lmp_unknown INTEGER NOT NULL DEFAULT 0,
  flow TEXT,
  irregular_periods INTEGER NOT NULL DEFAULT 0,
  menstrual_symptoms_json TEXT,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS screenings (
  id TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL,
  reported_symptoms_json TEXT NOT NULL,
  medical_history TEXT,
  hemoglobin REAL,
  dietary_habit TEXT NOT NULL,
  iron_intake TEXT NOT NULL,
  nutritional_patterns TEXT,
  lifestyle_notes TEXT,
  risk_level TEXT NOT NULL,
  contributing_factors_json TEXT NOT NULL,
  screened_on TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS followups (
  id TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  risk_level TEXT NOT NULL,
  action TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL,
  notes_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS sync_outbox (
  id TEXT PRIMARY KEY NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY NOT NULL,
  actor_id TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS health_reports (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  student_id TEXT,
  risk_level TEXT,
  created_at TEXT NOT NULL,
  summary_text TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS managed_users (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  assignment TEXT NOT NULL,
  status TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'synced'
);

CREATE INDEX IF NOT EXISTS idx_menstrual_student ON menstrual_baselines(student_id);
CREATE INDEX IF NOT EXISTS idx_screenings_student ON screenings(student_id);
CREATE INDEX IF NOT EXISTS idx_followups_status ON followups(status);
CREATE INDEX IF NOT EXISTS idx_outbox_status ON sync_outbox(sync_status);
`;

export async function runMigrations(db: SQLiteAdapter): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version;',
  );
  const currentVersion = row?.user_version ?? 0;

  if (currentVersion < 1) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(SCHEMA_V1_SQL);
      await db.execAsync(`PRAGMA user_version = 1;`);
    });
  }

  if (currentVersion < 2) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS period_logs (
          id TEXT PRIMARY KEY NOT NULL,
          student_id TEXT NOT NULL,
          start_date TEXT NOT NULL,
          duration_days INTEGER NOT NULL,
          flow TEXT NOT NULL,
          pad_every_2hrs INTEGER NOT NULL DEFAULT 0,
          large_clots INTEGER NOT NULL DEFAULT 0,
          sudden_flooding INTEGER NOT NULL DEFAULT 0,
          missed_90_days INTEGER NOT NULL DEFAULT 0,
          missed_school_days INTEGER NOT NULL DEFAULT 0,
          notes TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          sync_status TEXT NOT NULL DEFAULT 'pending'
        );

        CREATE TABLE IF NOT EXISTS symptom_logs (
          id TEXT PRIMARY KEY NOT NULL,
          student_id TEXT NOT NULL,
          log_date TEXT NOT NULL,
          symptoms_json TEXT NOT NULL,
          cramps_severity TEXT NOT NULL DEFAULT 'None',
          iron_rich_food_today TEXT NOT NULL DEFAULT 'Weekly',
          tea_after_meals INTEGER NOT NULL DEFAULT 0,
          hemoglobin REAL,
          doctor_suggestion TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          sync_status TEXT NOT NULL DEFAULT 'pending'
        );

        CREATE INDEX IF NOT EXISTS idx_period_logs_student ON period_logs(student_id, start_date);
        CREATE INDEX IF NOT EXISTS idx_symptom_logs_student ON symptom_logs(student_id, log_date);
      `);
      await db.execAsync(`PRAGMA user_version = 2;`);
    });
  }

  if (currentVersion < 3) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        DELETE FROM menstrual_baselines
        WHERE student_id IN (SELECT id FROM students WHERE created_by = 'seed');
        DELETE FROM screenings
        WHERE student_id IN (SELECT id FROM students WHERE created_by = 'seed');
        DELETE FROM sync_outbox
        WHERE entity_id IN (SELECT id FROM students WHERE created_by = 'seed')
           OR entity_id IN ('u-1', 'u-2', 'u-3', 'u-4', 'u-5', 'fu-1', 'fu-2', 'fu-3', 'fu-4', 'rep-1', 'rep-2', 'rep-3');
        DELETE FROM students WHERE created_by = 'seed';
        DELETE FROM followups WHERE id IN ('fu-1', 'fu-2', 'fu-3', 'fu-4');
        DELETE FROM health_reports WHERE id IN ('rep-1', 'rep-2', 'rep-3');
        DELETE FROM managed_users WHERE id IN ('u-1', 'u-2', 'u-3', 'u-4', 'u-5');
      `);
      await db.execAsync(`PRAGMA user_version = 3;`);
    });
  }

  if (currentVersion < 4) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        DELETE FROM menstrual_baselines
        WHERE student_id IN (SELECT id FROM students WHERE created_by = 'seed' OR id LIKE '11111111-1111-4111-8111-%')
           OR student_id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM screenings
        WHERE student_id IN (SELECT id FROM students WHERE created_by = 'seed' OR id LIKE '11111111-1111-4111-8111-%')
           OR student_id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM period_logs
        WHERE student_id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM symptom_logs
        WHERE student_id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM sync_outbox
        WHERE entity_id IN (SELECT id FROM students WHERE created_by = 'seed' OR id LIKE '11111111-1111-4111-8111-%')
           OR entity_id LIKE '11111111-1111-4111-8111-%'
           OR entity_id LIKE '22222222-2222-4222-8222-%'
           OR entity_id LIKE '33333333-3333-4333-8333-%'
           OR entity_id IN ('u-1', 'u-2', 'u-3', 'u-4', 'u-5', 'fu-1', 'fu-2', 'fu-3', 'fu-4', 'rep-1', 'rep-2', 'rep-3', 'rep-4');
        DELETE FROM students
        WHERE created_by = 'seed' OR id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM followups
        WHERE id LIKE '22222222-2222-4222-8222-%'
           OR id IN ('fu-1', 'fu-2', 'fu-3', 'fu-4')
           OR student_id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM health_reports
        WHERE id LIKE '33333333-3333-4333-8333-%'
           OR id IN ('rep-1', 'rep-2', 'rep-3', 'rep-4')
           OR student_id LIKE '11111111-1111-4111-8111-%';
        DELETE FROM managed_users
        WHERE id IN ('u-1', 'u-2', 'u-3', 'u-4', 'u-5');
      `);
      await db.execAsync(`PRAGMA user_version = 4;`);
    });
  }

  if (currentVersion < 5) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS local_accounts (
          uid TEXT PRIMARY KEY NOT NULL,
          auth_email TEXT NOT NULL,
          username TEXT,
          phone_normalized TEXT,
          external_id TEXT,
          full_name TEXT NOT NULL,
          role TEXT NOT NULL,
          school_id TEXT,
          school_name TEXT,
          status TEXT NOT NULL DEFAULT 'active',
          offline_pin_hash TEXT,
          student_record_id TEXT,
          pending_firebase_provision INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_local_accounts_username ON local_accounts(username);
        CREATE INDEX IF NOT EXISTS idx_local_accounts_phone ON local_accounts(phone_normalized);
        CREATE INDEX IF NOT EXISTS idx_local_accounts_ext_id ON local_accounts(external_id);
      `);
      await db.execAsync(`PRAGMA user_version = 5;`);
    });
  }

  if (currentVersion < 6) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS know_more_messages (
          id TEXT PRIMARY KEY NOT NULL,
          owner_uid TEXT NOT NULL,
          sender TEXT NOT NULL,
          message_text TEXT NOT NULL,
          intent TEXT,
          response_mode TEXT,
          source_attribution TEXT,
          follow_up_question TEXT,
          is_safety_escalation INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_know_more_messages_owner
          ON know_more_messages(owner_uid, created_at);

        CREATE TABLE IF NOT EXISTS know_more_faqs (
          id TEXT PRIMARY KEY NOT NULL,
          category TEXT NOT NULL,
          language TEXT NOT NULL,
          question TEXT NOT NULL,
          answer TEXT NOT NULL,
          follow_up TEXT,
          keywords_json TEXT NOT NULL,
          source_label TEXT NOT NULL,
          is_urgent INTEGER NOT NULL DEFAULT 0,
          updated_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_know_more_faqs_lang
          ON know_more_faqs(language, category);
      `);
      await db.execAsync(`PRAGMA user_version = ${LATEST_SCHEMA_VERSION};`);
    });
  }

  return LATEST_SCHEMA_VERSION;
}
