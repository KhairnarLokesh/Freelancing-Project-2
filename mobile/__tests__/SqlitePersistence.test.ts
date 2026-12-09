import { closeDatabase, initDatabase } from '../src/db/database';
import { LATEST_SCHEMA_VERSION, runMigrations } from '../src/db/schema';
import { settingsRepo } from '../src/db/repositories/settingsRepo';
import { sessionRepo } from '../src/db/repositories/sessionRepo';
import { menstrualRepo } from '../src/db/repositories/menstrualRepo';
import { clinicalRepo } from '../src/db/repositories/clinicalRepo';
import type { AuditLogRow, SyncOutboxRow } from '../src/db/types';
import { usePreInfoStore } from '../src/store/usePreInfoStore';
import { useClinicalStore } from '../src/store/useClinicalStore';

const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe('SQLite Schema, Repositories & Store Persistence (01-02-PLAN)', () => {
  beforeEach(async () => {
    await closeDatabase();
    usePreInfoStore.getState().resetPreInfo();
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('initializes schema tables and sets PRAGMA user_version = 1', async () => {
    const db = await initDatabase();

    const versionRow = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version;',
    );
    expect(versionRow?.user_version).toBe(LATEST_SCHEMA_VERSION);

    const tables = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table'",
    );
    const tableNames = tables.map((t) => t.name);

    for (const required of [
      'app_settings',
      'user_session',
      'students',
      'menstrual_baselines',
      'screenings',
      'followups',
      'sync_outbox',
      'audit_logs',
      'health_reports',
      'managed_users',
      'local_accounts',
    ]) {
      expect(tableNames).toContain(required);
    }
  });

  it('round-trips settingsRepo language_code and onboarding flags', async () => {
    await initDatabase();

    expect(await settingsRepo.getLanguageCode()).toBeNull();
    expect(await settingsRepo.isOnboardingCompleted()).toBe(false);

    await settingsRepo.setLanguageCode('mr');
    await settingsRepo.setOnboardingCompleted(true);

    expect(await settingsRepo.getLanguageCode()).toBe('mr');
    expect(await settingsRepo.isOnboardingCompleted()).toBe(true);
  });

  it('persists user_session and verifies SHA-256 offline PIN', async () => {
    await initDatabase();

    const saved = await sessionRepo.saveSession({
      uid: 'uid-teacher-1',
      identifier: 'priya@school.in',
      role: 'teacher',
      schoolId: 'school-zp-1',
      status: 'active',
      offlinePin: '4321',
    });

    expect(saved.uid).toBe('uid-teacher-1');
    expect(saved.offline_pin_hash).toBeTruthy();
    expect(saved.offline_pin_hash).not.toBe('4321');
    expect(await sessionRepo.verifySessionPin('4321')).toBe(true);
    expect(await sessionRepo.verifySessionPin('0000')).toBe(false);

    await sessionRepo.clearSession();
    expect(await sessionRepo.getActiveSession()).toBeNull();
  });

  it('menstrualRepo atomically inserts baseline + pending sync_outbox + audit_logs without fabricating LMP dates', async () => {
    const db = await initDatabase();

    const saved = await menstrualRepo.saveBaseline({
      studentId: 'student-uuid-1',
      menarcheStarted: true,
      periodDurationDays: 5,
      periodDurationIsDefault: true,
      cycleLengthDays: 28,
      cycleLengthIsDefault: true,
      lmpDate: '2026-12-01',
      lmpUnknown: true, // Should force lmp_date = NULL
      actorId: 'student-uuid-1',
    });

    expect(saved.id).toMatch(UUID_V4_REGEX);
    expect(saved.period_duration_is_default).toBe(1);
    expect(saved.cycle_length_is_default).toBe(1);
    expect(saved.lmp_unknown).toBe(1);
    expect(saved.lmp_date).toBeNull();
    expect(saved.sync_status).toBe('pending');

    const outbox = await db.getFirstAsync<SyncOutboxRow>(
      'SELECT * FROM sync_outbox WHERE entity_id = ?',
      saved.id,
    );
    expect(outbox).toBeTruthy();
    expect(outbox?.id).toMatch(UUID_V4_REGEX);
    expect(outbox?.entity_type).toBe('menstrual_baselines');
    expect(outbox?.sync_status).toBe('pending');

    const audit = await db.getFirstAsync<AuditLogRow>(
      'SELECT * FROM audit_logs WHERE entity_id = ?',
      saved.id,
    );
    expect(audit).toBeTruthy();
    expect(audit?.action).toBe('menstrual_baseline_saved');
  });

  it('usePreInfoStore.commitToSqlite persists pre-menarche shortcut cleanly', async () => {
    const db = await initDatabase();
    const store = usePreInfoStore.getState();

    store.setStudentDraft({
      fullName: 'Ananya Patil',
      studentId: 'student-1042',
      classSection: '8-B',
      school: 'Z.P. High School',
      guardianContact: '+91 9823012345',
    });
    store.selectPreMenarche();

    const saved = await store.commitToSqlite();
    expect(saved).toBeTruthy();
    expect(saved?.menarche_started).toBe(0);
    expect(saved?.period_duration_days).toBeNull();
    expect(saved?.cycle_length_days).toBeNull();
    expect(saved?.lmp_date).toBeNull();
    expect(await settingsRepo.isOnboardingCompleted(db)).toBe(true);
  });

  it('useClinicalStore hydrates empty SQLite cleanly, persists new student+screening, and syncs outbox', async () => {
    const db = await initDatabase();

    await useClinicalStore.getState().hydrateFromDb();
    const initialCount = useClinicalStore.getState().students.length;
    expect(initialCount).toBe(0);

    useClinicalStore.getState().updateWizardDraft({
      name: 'Meghna Shinde',
      studentId: '1099',
      hemoglobin: '',
      ironIntake: 'Rarely',
      flow: 'Heavy',
      reportedSymptoms: ['Fatigue', 'Dizziness'],
    });

    const created = useClinicalStore.getState().saveWizardStudent();
    expect(created.id).toMatch(UUID_V4_REGEX);
    expect(created.hemoglobin).toBeNull();
    expect(created.riskLevel).toBe('High');

    // Wait briefly for fire-and-forget SQLite write
    await new Promise((r) => setTimeout(r, 30));

    const persistedStudent = await db.getFirstAsync<{
      id: string;
      full_name: string;
      sync_status: string;
    }>('SELECT id, full_name, sync_status FROM students WHERE id = ?', created.id);
    expect(persistedStudent?.full_name).toBe('Meghna Shinde');
    expect(persistedStudent?.sync_status).toBe('pending');

    const snapshotAfter = await clinicalRepo.loadClinicalSnapshot(db);
    expect(snapshotAfter.students.some((s) => s.id === created.id)).toBe(true);
    expect(snapshotAfter.pendingSyncItems.length).toBeGreaterThan(0);

    await clinicalRepo.markOutboxSynced(db);
    const snapshotSynced = await clinicalRepo.loadClinicalSnapshot(db);
    expect(snapshotSynced.pendingSyncItems.length).toBe(0);
    expect(snapshotSynced.lastSyncLabel).toBe('just now');
  });

  it('migrates v2 SQLite to v3 by purging legacy seeded students, users, followups, and reports while keeping real rows', async () => {
    const db = await initDatabase();

    // Simulate legacy v2 seeded rows plus one real record
    await db.execAsync('PRAGMA user_version = 2;');
    await db.runAsync(
      `INSERT INTO students (id, external_id, full_name, age, class_section, school_name, guardian_contact, created_by, updated_at, sync_status)
       VALUES ('11111111-1111-4111-8111-111111111042', '1042', 'Legacy Seed Student', 14, '8-B', 'Seed School', NULL, 'seed', '2026-12-01T00:00:00Z', 'synced'),
              ('real-stu-1', '2001', 'Real Student', 15, '9-A', 'Real School', NULL, 'teacher', '2026-12-09T00:00:00Z', 'pending')`,
    );
    await db.runAsync(
      `INSERT INTO managed_users (id, name, role, assignment, status, updated_at, sync_status)
       VALUES ('u-1', 'Seed Teacher', 'Teacher', '8-B', 'Active', '2026-12-01T00:00:00Z', 'synced'),
              ('real-uid-1', 'Real Teacher', 'Teacher', 'Pug', 'Pending', '2026-12-09T00:00:00Z', 'synced')`,
    );
    await db.runAsync(
      `INSERT INTO followups (id, student_id, student_name, risk_level, action, due_date, status, notes_json, updated_at, sync_status)
       VALUES ('22222222-2222-4222-8222-222222222001', '11111111-1111-4111-8111-111111111042', 'Legacy Seed Student', 'High', 'Refer', 'Due 12 Dec', 'Pending', '[]', '2026-12-01T00:00:00Z', 'synced')`,
    );
    await db.runAsync(
      `INSERT INTO health_reports (id, title, subtitle, student_id, risk_level, created_at, summary_text, updated_at, sync_status)
       VALUES ('33333333-3333-4333-8333-333333333004', 'Riya Kulkarni', 'Screened 02 Dec 2026', '11111111-1111-4111-8111-111111111051', 'Low', '02 Dec 2026', 'Text', '2026-12-01T00:00:00Z', 'synced')`,
    );

    await runMigrations(db);

    const snapshot = await clinicalRepo.loadClinicalSnapshot(db);
    expect(snapshot.students.map((s) => s.id)).toEqual(['real-stu-1']);
    expect(snapshot.managedUsers.map((u) => u.id)).toEqual(['real-uid-1']);
    expect(snapshot.followUps).toHaveLength(0);
    expect(snapshot.reports).toHaveLength(0);
  });
});
