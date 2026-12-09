import type { RiskLevel } from '../../types/navigation';
import { getDatabase } from '../database';
import {
  type AccountStatus,
  type DietaryHabit,
  type FollowUpItem,
  type FollowUpStatus,
  type HealthReportItem,
  type IronIntake,
  type ManagedUser,
  type MenstrualFlow,
  type StudentRecord,
  type SyncPendingItem,
} from '../seedData';
import { generateUuidV4, nowIsoUtc, type SQLiteAdapter, type SyncOutboxRow } from '../types';
import { enqueueSyncAndAudit } from './outboxHelper';
import { settingsRepo } from './settingsRepo';

export interface ClinicalSnapshot {
  students: StudentRecord[];
  followUps: FollowUpItem[];
  reports: HealthReportItem[];
  managedUsers: ManagedUser[];
  pendingSyncItems: SyncPendingItem[];
  syncedCount: number;
  lastSyncLabel: string;
}

interface RawJoinedStudentRow {
  id: string;
  external_id: string | null;
  full_name: string;
  age: number;
  class_section: string;
  school_name: string;
  guardian_contact: string | null;
  lmp_date: string | null;
  cycle_length_days: number | null;
  period_duration_days: number | null;
  flow: string | null;
  irregular_periods: number | null;
  menstrual_symptoms_json: string | null;
  reported_symptoms_json: string | null;
  medical_history: string | null;
  hemoglobin: number | null;
  dietary_habit: string | null;
  iron_intake: string | null;
  nutritional_patterns: string | null;
  lifestyle_notes: string | null;
  risk_level: string | null;
  contributing_factors_json: string | null;
  screened_on: string | null;
}

function safeParseArray(json: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const clinicalRepo = {
  async loadClinicalSnapshot(
    dbOverride?: SQLiteAdapter,
  ): Promise<ClinicalSnapshot> {
    const db = dbOverride ?? (await getDatabase());

    const joinedStudents = await db.getAllAsync<RawJoinedStudentRow>(
      `SELECT
        st.id,
        st.external_id,
        st.full_name,
        st.age,
        st.class_section,
        st.school_name,
        st.guardian_contact,
        mb.lmp_date,
        mb.cycle_length_days,
        mb.period_duration_days,
        mb.flow,
        mb.irregular_periods,
        mb.menstrual_symptoms_json,
        sc.reported_symptoms_json,
        sc.medical_history,
        sc.hemoglobin,
        sc.dietary_habit,
        sc.iron_intake,
        sc.nutritional_patterns,
        sc.lifestyle_notes,
        sc.risk_level,
        sc.contributing_factors_json,
        sc.screened_on
      FROM students st
      LEFT JOIN menstrual_baselines mb
        ON mb.id = (
          SELECT id FROM menstrual_baselines
          WHERE student_id = st.id
          ORDER BY updated_at DESC
          LIMIT 1
        )
      LEFT JOIN screenings sc
        ON sc.id = (
          SELECT id FROM screenings
          WHERE student_id = st.id
          ORDER BY updated_at DESC
          LIMIT 1
        )
      ORDER BY st.rowid DESC`,
    );

    const students: StudentRecord[] = joinedStudents.map((r) => ({
      id: r.id,
      externalId: r.external_id ?? r.id.slice(0, 6),
      name: r.full_name,
      age: r.age,
      classSection: r.class_section,
      school: r.school_name,
      guardianContact: r.guardian_contact ?? 'Not provided',
      lastPeriodDate: r.lmp_date ?? 'Not recorded',
      cycleLengthDays: r.cycle_length_days ?? 28,
      periodDurationDays: r.period_duration_days ?? 5,
      flow: (r.flow as MenstrualFlow) || 'Normal',
      irregularPeriods: r.irregular_periods === 1,
      menstrualSymptoms: safeParseArray(r.menstrual_symptoms_json),
      reportedSymptoms: safeParseArray(r.reported_symptoms_json),
      medicalHistory: r.medical_history ?? 'None reported',
      hemoglobin: r.hemoglobin,
      dietaryHabit: (r.dietary_habit as DietaryHabit) || 'Mixed',
      ironIntake: (r.iron_intake as IronIntake) || 'Weekly',
      nutritionalPatterns: r.nutritional_patterns ?? 'Not specified',
      lifestyleNotes: r.lifestyle_notes ?? 'None',
      riskLevel: (r.risk_level as RiskLevel) || 'Low',
      contributingFactors: safeParseArray(r.contributing_factors_json),
      screenedOn: r.screened_on ?? 'Today',
    }));

    const followUpRows = await db.getAllAsync<{
      id: string;
      student_id: string;
      student_name: string;
      risk_level: string;
      action: string;
      due_date: string;
      status: string;
      notes_json: string;
    }>('SELECT * FROM followups ORDER BY updated_at DESC');

    const followUps: FollowUpItem[] = followUpRows.map((f) => ({
      id: f.id,
      studentId: f.student_id,
      studentName: f.student_name,
      riskLevel: f.risk_level as RiskLevel,
      action: f.action,
      dueDate: f.due_date,
      status: f.status as FollowUpStatus,
      notes: safeParseArray(f.notes_json),
    }));

    const reportRows = await db.getAllAsync<{
      id: string;
      title: string;
      subtitle: string;
      student_id: string | null;
      risk_level: string | null;
      created_at: string;
      summary_text: string;
    }>('SELECT * FROM health_reports ORDER BY updated_at DESC');

    const reports: HealthReportItem[] = reportRows.map((r) => ({
      id: r.id,
      title: r.title,
      subtitle: r.subtitle,
      studentId: r.student_id ?? undefined,
      riskLevel: (r.risk_level as RiskLevel) ?? undefined,
      createdAt: r.created_at,
      summaryText: r.summary_text,
    }));

    const userRows = await db.getAllAsync<{
      id: string;
      name: string;
      role: string;
      assignment: string;
      status: string;
    }>('SELECT * FROM managed_users ORDER BY rowid ASC');

    const managedUsers: ManagedUser[] = userRows.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role as 'Teacher' | 'Healthcare Worker',
      assignment: u.assignment,
      status: u.status as AccountStatus,
    }));

    const outboxRows = await db.getAllAsync<{
      id: string;
      entity_type: string;
      payload_json: string;
    }>(
      "SELECT id, entity_type, payload_json FROM sync_outbox WHERE sync_status = 'pending' ORDER BY created_at DESC",
    );

    const pendingSyncItems: SyncPendingItem[] = outboxRows.map((o) => {
      let label = `${o.entity_type} update`;
      try {
        const parsed = JSON.parse(o.payload_json) as {
          summary?: string;
          name?: string;
          studentName?: string;
          title?: string;
        };
        label =
          parsed.summary ??
          (parsed.name ? `New student: ${parsed.name}` : undefined) ??
          (parsed.studentName
            ? `Follow-up: ${parsed.studentName}`
            : undefined) ??
          (parsed.title ? `Report: ${parsed.title}` : undefined) ??
          label;
      } catch {
        // Use fallback label
      }
      return { id: o.id, label, status: 'Waiting' };
    });

    const syncedRow = await db.getFirstAsync<{ count: number }>(
      "SELECT COUNT(*) as count FROM sync_outbox WHERE sync_status = 'synced'",
    );
    const lastSyncLabel = await settingsRepo.getLastSyncLabel(db);

    return {
      students,
      followUps,
      reports,
      managedUsers,
      pendingSyncItems,
      syncedCount: syncedRow?.count ?? 0,
      lastSyncLabel,
    };
  },

  async saveStudentWithBaselineAndScreening(
    student: StudentRecord,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO students (
          id, external_id, full_name, age, class_section, school_name, guardian_contact, created_by, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        student.id,
        student.externalId,
        student.name,
        student.age,
        student.classSection,
        student.school,
        student.guardianContact,
        'teacher',
        timestamp,
      );

      await db.runAsync(
        `INSERT INTO menstrual_baselines (
          id, student_id, menarche_started, period_duration_days, period_duration_is_default,
          cycle_length_days, cycle_length_is_default, lmp_date, lmp_unknown,
          flow, irregular_periods, menstrual_symptoms_json, updated_at, sync_status
        ) VALUES (?, ?, 1, ?, 0, ?, 0, ?, 0, ?, ?, ?, ?, 'pending')`,
        generateUuidV4(),
        student.id,
        student.periodDurationDays,
        student.cycleLengthDays,
        student.lastPeriodDate,
        student.flow,
        student.irregularPeriods ? 1 : 0,
        JSON.stringify(student.menstrualSymptoms),
        timestamp,
      );

      const screeningId = generateUuidV4();
      await db.runAsync(
        `INSERT INTO screenings (
          id, student_id, reported_symptoms_json, medical_history, hemoglobin,
          dietary_habit, iron_intake, nutritional_patterns, lifestyle_notes,
          risk_level, contributing_factors_json, screened_on, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        screeningId,
        student.id,
        JSON.stringify(student.reportedSymptoms),
        student.medicalHistory,
        student.hemoglobin,
        student.dietaryHabit,
        student.ironIntake,
        student.nutritionalPatterns,
        student.lifestyleNotes,
        student.riskLevel,
        JSON.stringify(student.contributingFactors),
        student.screenedOn,
        timestamp,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'students',
        entityId: student.id,
        operation: 'insert',
        payload: {
          summary: `New student: ${student.name}`,
          studentId: student.id,
          externalId: student.externalId,
          screeningId,
          riskLevel: student.riskLevel,
        },
        auditAction: 'student_registered_and_screened',
      });
    });
  },

  async appendScreening(
    student: StudentRecord,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();
    const screeningId = generateUuidV4();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO screenings (
          id, student_id, reported_symptoms_json, medical_history, hemoglobin,
          dietary_habit, iron_intake, nutritional_patterns, lifestyle_notes,
          risk_level, contributing_factors_json, screened_on, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        screeningId,
        student.id,
        JSON.stringify(student.reportedSymptoms),
        student.medicalHistory,
        student.hemoglobin,
        student.dietaryHabit,
        student.ironIntake,
        student.nutritionalPatterns,
        student.lifestyleNotes,
        student.riskLevel,
        JSON.stringify(student.contributingFactors),
        student.screenedOn,
        timestamp,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'screenings',
        entityId: screeningId,
        operation: 'insert',
        payload: {
          summary: `Risk screening: ${student.name} (${student.riskLevel})`,
          studentId: student.id,
          riskLevel: student.riskLevel,
        },
        auditAction: 'screening_evaluated',
      });
    });
  },

  async insertFollowUp(
    item: FollowUpItem,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO followups (
          id, student_id, student_name, risk_level, action, due_date, status, notes_json, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        item.id,
        item.studentId,
        item.studentName,
        item.riskLevel,
        item.action,
        item.dueDate,
        item.status,
        JSON.stringify(item.notes),
        timestamp,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'followups',
        entityId: item.id,
        operation: 'insert',
        payload: { summary: `Follow-up: ${item.studentName}`, ...item },
        auditAction: 'followup_created',
      });
    });
  },

  async updateFollowUpStatus(
    followUpId: string,
    status: FollowUpStatus,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE followups SET status = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
        status,
        timestamp,
        followUpId,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'followups',
        entityId: followUpId,
        operation: 'update',
        payload: { summary: `Follow-up marked ${status}`, followUpId, status },
        auditAction: 'followup_status_updated',
      });
    });
  },

  async updateFollowUpNotes(
    followUpId: string,
    notes: string[],
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE followups SET notes_json = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
        JSON.stringify(notes),
        timestamp,
        followUpId,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'followups',
        entityId: followUpId,
        operation: 'update',
        payload: { summary: 'Follow-up note updated', followUpId, notes },
        auditAction: 'followup_note_added',
      });
    });
  },

  async insertReport(
    report: HealthReportItem,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO health_reports (
          id, title, subtitle, student_id, risk_level, created_at, summary_text, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        report.id,
        report.title,
        report.subtitle,
        report.studentId ?? null,
        report.riskLevel ?? null,
        report.createdAt,
        report.summaryText,
        timestamp,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'health_reports',
        entityId: report.id,
        operation: 'insert',
        payload: { summary: `Report: ${report.title}`, id: report.id },
        auditAction: 'health_report_generated',
      });
    });
  },

  async markOutboxSynced(dbOverride?: SQLiteAdapter): Promise<string> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();
    const label = 'just now';

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE sync_outbox SET sync_status = 'synced', updated_at = ? WHERE sync_status = 'pending'`,
        timestamp,
      );
      await db.runAsync(
        `UPDATE students SET sync_status = 'synced' WHERE sync_status = 'pending'`,
      );
      await db.runAsync(
        `UPDATE menstrual_baselines SET sync_status = 'synced' WHERE sync_status = 'pending'`,
      );
      await db.runAsync(
        `UPDATE screenings SET sync_status = 'synced' WHERE sync_status = 'pending'`,
      );
      await db.runAsync(
        `UPDATE followups SET sync_status = 'synced' WHERE sync_status = 'pending'`,
      );
      await db.runAsync(
        `UPDATE health_reports SET sync_status = 'synced' WHERE sync_status = 'pending'`,
      );
      await settingsRepo.setLastSyncLabel(label, db);
    });

    return label;
  },

  async updateManagedUser(
    user: ManagedUser,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE managed_users SET assignment = ?, status = ?, updated_at = ?, sync_status = 'pending' WHERE id = ?`,
        user.assignment,
        user.status,
        timestamp,
        user.id,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'managed_users',
        entityId: user.id,
        operation: 'update',
        payload: { summary: `User updated: ${user.name}`, ...user },
        auditAction: 'admin_user_updated',
      });
    });
  },

  /**
   * Upserts remote Teacher & Healthcare Worker accounts fetched by Admin from
   * Firestore `/users`, preserving any locally queued pending outbox edits.
   */
  async upsertManagedUsersFromRemote(
    remoteUsers: ManagedUser[],
    dbOverride?: SQLiteAdapter,
  ): Promise<number> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();
    let count = 0;

    await db.withTransactionAsync(async () => {
      for (const user of remoteUsers) {
        const pendingLocal = await db.getFirstAsync<{ id: string }>(
          `SELECT id FROM sync_outbox
           WHERE entity_type = 'managed_users' AND entity_id = ? AND sync_status IN ('pending', 'error')`,
          user.id,
        );
        if (pendingLocal) {
          continue;
        }
        await db.runAsync(
          `INSERT INTO managed_users (
            id, name, role, assignment, status, updated_at, sync_status
          ) VALUES (?, ?, ?, ?, ?, ?, 'synced')
          ON CONFLICT(id) DO UPDATE SET
            name = excluded.name,
            role = excluded.role,
            assignment = excluded.assignment,
            status = excluded.status,
            updated_at = excluded.updated_at,
            sync_status = 'synced'`,
          user.id,
          user.name,
          user.role,
          user.assignment,
          user.status,
          timestamp,
        );
        count += 1;
      }
    });

    return count;
  },

  async getPendingOutboxRows(
    dbOverride?: SQLiteAdapter,
  ): Promise<SyncOutboxRow[]> {
    const db = dbOverride ?? (await getDatabase());
    return db.getAllAsync<SyncOutboxRow>(
      `SELECT * FROM sync_outbox
       WHERE sync_status IN ('pending', 'error')
       ORDER BY created_at ASC`,
    );
  },

  async markOutboxRowSynced(
    outboxId: string,
    entityType: string,
    entityId: string,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();
    const tableMap: Record<string, string> = {
      students: 'students',
      menstrual_baselines: 'menstrual_baselines',
      screenings: 'screenings',
      followups: 'followups',
      health_reports: 'health_reports',
      managed_users: 'managed_users',
    };

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE sync_outbox
         SET sync_status = 'synced', attempts = attempts + 1, last_error = NULL, updated_at = ?
         WHERE id = ?`,
        timestamp,
        outboxId,
      );
      const targetTable = tableMap[entityType];
      if (targetTable) {
        await db.runAsync(
          `UPDATE ${targetTable} SET sync_status = 'synced' WHERE id = ?`,
          entityId,
        );
      }
    });
  },

  async markOutboxRowError(
    outboxId: string,
    errorMessage: string,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const timestamp = nowIsoUtc();
    await db.runAsync(
      `UPDATE sync_outbox
       SET sync_status = 'error', attempts = attempts + 1, last_error = ?, updated_at = ?
       WHERE id = ?`,
      errorMessage,
      timestamp,
      outboxId,
    );
  },

  /**
   * Merges pulled Firestore student, append-only screening, and followup docs
   * into local SQLite without overwriting historical screenings.
   */
  async mergeRemoteRecords(
    params: {
      students?: Array<Record<string, unknown>>;
      screenings?: Array<Record<string, unknown>>;
      followups?: Array<Record<string, unknown>>;
    },
    dbOverride?: SQLiteAdapter,
  ): Promise<number> {
    const db = dbOverride ?? (await getDatabase());
    let merged = 0;

    await db.withTransactionAsync(async () => {
      for (const s of params.students ?? []) {
        const id = String(s.id ?? '');
        if (!id) continue;
        const existing = await db.getFirstAsync<{ updated_at: string }>(
          'SELECT updated_at FROM students WHERE id = ?',
          id,
        );
        const remoteUpdated = String(s.updatedAt ?? s.updated_at ?? nowIsoUtc());
        if (!existing || remoteUpdated > existing.updated_at) {
          await db.runAsync(
            `INSERT INTO students (
              id, external_id, full_name, age, class_section, school_name, guardian_contact, created_by, updated_at, sync_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')
            ON CONFLICT(id) DO UPDATE SET
              full_name = excluded.full_name,
              age = excluded.age,
              class_section = excluded.class_section,
              school_name = excluded.school_name,
              guardian_contact = excluded.guardian_contact,
              updated_at = excluded.updated_at,
              sync_status = 'synced'`,
            id,
            String(s.externalId ?? s.external_id ?? id.slice(0, 6)),
            String(s.name ?? s.full_name ?? 'Student'),
            Number(s.age ?? 14),
            String(s.classSection ?? s.class_section ?? '8-B'),
            String(s.school ?? s.school_name ?? 'Z.P. High School'),
            s.guardianContact ? String(s.guardianContact) : null,
            'sync',
            remoteUpdated,
          );
          merged += 1;
        }
      }

      // Append-only screenings: never overwrite historical screening visits
      for (const sc of params.screenings ?? []) {
        const id = String(sc.id ?? '');
        const studentId = String(sc.studentId ?? sc.student_id ?? '');
        if (!id || !studentId) continue;
        const exists = await db.getFirstAsync<{ id: string }>(
          'SELECT id FROM screenings WHERE id = ?',
          id,
        );
        if (!exists) {
          await db.runAsync(
            `INSERT INTO screenings (
              id, student_id, reported_symptoms_json, medical_history, hemoglobin,
              dietary_habit, iron_intake, nutritional_patterns, lifestyle_notes,
              risk_level, contributing_factors_json, screened_on, updated_at, sync_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')`,
            id,
            studentId,
            JSON.stringify(sc.reportedSymptoms ?? []),
            String(sc.medicalHistory ?? 'None reported'),
            typeof sc.hemoglobin === 'number' ? sc.hemoglobin : null,
            String(sc.dietaryHabit ?? 'Mixed'),
            String(sc.ironIntake ?? 'Weekly'),
            String(sc.nutritionalPatterns ?? ''),
            String(sc.lifestyleNotes ?? ''),
            String(sc.riskLevel ?? 'Low'),
            JSON.stringify(sc.contributingFactors ?? []),
            String(sc.screenedOn ?? 'Today'),
            String(sc.updatedAt ?? nowIsoUtc()),
          );
          merged += 1;
        }
      }

      // Append-only / status-merged followups
      for (const fu of params.followups ?? []) {
        const id = String(fu.id ?? '');
        const studentId = String(fu.studentId ?? fu.student_id ?? '');
        if (!id || !studentId) continue;
        await db.runAsync(
          `INSERT INTO followups (
            id, student_id, student_name, risk_level, action, due_date, status, notes_json, updated_at, sync_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced')
          ON CONFLICT(id) DO UPDATE SET
            status = excluded.status,
            notes_json = excluded.notes_json,
            updated_at = excluded.updated_at,
            sync_status = 'synced'`,
          id,
          studentId,
          String(fu.studentName ?? 'Student'),
          String(fu.riskLevel ?? 'Medium'),
          String(fu.action ?? 'Refer to PHC'),
          String(fu.dueDate ?? 'Due 15 Dec'),
          String(fu.status ?? 'Pending'),
          JSON.stringify(fu.notes ?? []),
          String(fu.updatedAt ?? nowIsoUtc()),
        );
        merged += 1;
      }
    });

    return merged;
  },
};
