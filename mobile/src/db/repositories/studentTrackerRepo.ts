import type { RiskLevel } from '../../types/navigation';
import { getDatabase } from '../database';
import {
  generateUuidV4,
  nowIsoUtc,
  type MenstrualBaselineRow,
  type PeriodLogRow,
  type SQLiteAdapter,
  type StudentScreeningHistoryRow,
  type SymptomLogRow,
} from '../types';
import { enqueueSyncAndAudit } from './outboxHelper';
import type { StudentRecord } from '../seedData';
import {
  formatReadableDate,
  getDoctorSuggestions,
  todayIsoDate,
} from '../../utils/cycleHelpers';

export interface UpsertStudentProfileInput {
  id?: string;
  externalId: string;
  fullName: string;
  age?: number;
  classSection: string;
  schoolName: string;
  guardianContact?: string | null;
}

export interface RecordPeriodInput {
  studentId: string;
  startDate: string; // YYYY-MM-DD
  durationDays: number;
  flow: 'Light' | 'Normal' | 'Heavy';
  padEvery2Hrs: boolean;
  largeClots: boolean;
  suddenFlooding: boolean;
  missed90Days: boolean;
  missedSchoolDays: number;
  notes?: string;
}

export interface SaveSymptomCheckInInput {
  studentId: string;
  symptoms: string[];
  crampsSeverity: 'None' | 'Mild' | 'Moderate' | 'Severe';
  ironIntake: 'Daily' | 'Weekly' | 'Rarely';
  teaAfterMeals: boolean;
  hemoglobin: number | null;
  riskLevel: RiskLevel;
  contributingFactors: string[];
}

export interface StudentTrackerSnapshot {
  student: StudentRecord | null;
  baseline: MenstrualBaselineRow | null;
  periodLogs: PeriodLogRow[];
  symptomLogs: SymptomLogRow[];
  screeningHistory: StudentScreeningHistoryRow[];
}

function safeParseList(json: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const studentTrackerRepo = {
  /**
   * Ensures a registered Student has a persistent row in `students` (avoiding duplicates by external_id).
   */
  async upsertStudentFromOnboarding(
    input: UpsertStudentProfileInput,
    dbOverride?: SQLiteAdapter,
  ): Promise<string> {
    const db = dbOverride ?? (await getDatabase());
    const existing = await db.getFirstAsync<{ id: string }>(
      `SELECT id FROM students WHERE id = ? OR external_id = ? LIMIT 1`,
      input.id ?? '',
      input.externalId,
    );

    const id = existing?.id ?? input.id ?? generateUuidV4();
    const ts = nowIsoUtc();

    await db.withTransactionAsync(async () => {
      if (existing) {
        await db.runAsync(
          `UPDATE students
           SET full_name = ?, age = ?, class_section = ?, school_name = ?,
               guardian_contact = ?, updated_at = ?, sync_status = 'pending'
           WHERE id = ?`,
          input.fullName,
          input.age ?? 14,
          input.classSection,
          input.schoolName,
          input.guardianContact ?? null,
          ts,
          id,
        );
      } else {
        await db.runAsync(
          `INSERT INTO students (
            id, external_id, full_name, age, class_section, school_name,
            guardian_contact, created_by, updated_at, sync_status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'student_self', ?, 'pending')`,
          id,
          input.externalId,
          input.fullName,
          input.age ?? 14,
          input.classSection,
          input.schoolName,
          input.guardianContact ?? null,
          ts,
        );
      }

      await enqueueSyncAndAudit(db, {
        entityType: 'students',
        entityId: id,
        operation: existing ? 'update' : 'insert',
        payload: { id, ...input, updatedAt: ts },
        auditAction: 'student_profile_saved',
        actorId: id,
      });
    });

    return id;
  },

  /**
   * Records a student's interactive period entry into `period_logs` and updates
   * her latest `menstrual_baselines` cycle start date, duration, and flow.
   */
  async savePeriodLog(
    input: RecordPeriodInput,
    dbOverride?: SQLiteAdapter,
  ): Promise<PeriodLogRow> {
    const db = dbOverride ?? (await getDatabase());
    const id = generateUuidV4();
    const ts = nowIsoUtc();

    const row: PeriodLogRow = {
      id,
      student_id: input.studentId,
      start_date: input.startDate,
      duration_days: input.durationDays,
      flow: input.flow,
      pad_every_2hrs: input.padEvery2Hrs ? 1 : 0,
      large_clots: input.largeClots ? 1 : 0,
      sudden_flooding: input.suddenFlooding ? 1 : 0,
      missed_90_days: input.missed90Days ? 1 : 0,
      missed_school_days: input.missedSchoolDays,
      notes: input.notes ?? null,
      created_at: ts,
      updated_at: ts,
      sync_status: 'pending',
    };

    const existingBaseline = await db.getFirstAsync<MenstrualBaselineRow>(
      `SELECT * FROM menstrual_baselines WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1`,
      input.studentId,
    );

    const irregularFlag =
      input.missed90Days || input.durationDays > 7 ? 1 : 0;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO period_logs (
          id, student_id, start_date, duration_days, flow,
          pad_every_2hrs, large_clots, sudden_flooding, missed_90_days,
          missed_school_days, notes, created_at, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        row.id,
        row.student_id,
        row.start_date,
        row.duration_days,
        row.flow,
        row.pad_every_2hrs,
        row.large_clots,
        row.sudden_flooding,
        row.missed_90_days,
        row.missed_school_days,
        row.notes,
        row.created_at,
        row.updated_at,
      );

      if (existingBaseline) {
        await db.runAsync(
          `UPDATE menstrual_baselines
           SET menarche_started = 1,
               period_duration_days = ?,
               period_duration_is_default = 0,
               lmp_date = ?,
               lmp_unknown = 0,
               flow = ?,
               irregular_periods = ?,
               updated_at = ?,
               sync_status = 'pending'
           WHERE id = ?`,
          input.durationDays,
          input.startDate,
          input.flow,
          irregularFlag,
          ts,
          existingBaseline.id,
        );
      } else {
        await db.runAsync(
          `INSERT INTO menstrual_baselines (
            id, student_id, menarche_started, period_duration_days, period_duration_is_default,
            cycle_length_days, cycle_length_is_default, lmp_date, lmp_unknown,
            flow, irregular_periods, menstrual_symptoms_json, updated_at, sync_status
          ) VALUES (?, ?, 1, ?, 0, 28, 1, ?, 0, ?, ?, '[]', ?, 'pending')`,
          generateUuidV4(),
          input.studentId,
          input.durationDays,
          input.startDate,
          input.flow,
          irregularFlag,
          ts,
        );
      }

      await enqueueSyncAndAudit(db, {
        entityType: 'period_logs',
        entityId: row.id,
        operation: 'insert',
        payload: row,
        auditAction: 'student_period_recorded',
        actorId: input.studentId,
      });
    });

    return row;
  },

  /**
   * Saves a student's symptom & nutrition check-in alongside an updated
   * append-only screening row in SQLite.
   */
  async saveSymptomAndScreening(
    input: SaveSymptomCheckInInput,
    dbOverride?: SQLiteAdapter,
  ): Promise<{ symptomLog: SymptomLogRow; screeningId: string }> {
    const db = dbOverride ?? (await getDatabase());
    const symptomId = generateUuidV4();
    const screeningId = generateUuidV4();
    const ts = nowIsoUtc();
    const logDate = todayIsoDate();
    const screenedOn = formatReadableDate(logDate);

    const suggestion = getDoctorSuggestions({
      symptoms: input.symptoms,
      ironIntake: input.ironIntake,
      teaAfterMeals: input.teaAfterMeals,
      hemoglobin: input.hemoglobin,
    });

    const symptomLog: SymptomLogRow = {
      id: symptomId,
      student_id: input.studentId,
      log_date: logDate,
      symptoms_json: JSON.stringify(input.symptoms),
      cramps_severity: input.crampsSeverity,
      iron_rich_food_today: input.ironIntake,
      tea_after_meals: input.teaAfterMeals ? 1 : 0,
      hemoglobin: input.hemoglobin,
      doctor_suggestion: `${suggestion.title}: ${suggestion.message}`,
      created_at: ts,
      updated_at: ts,
      sync_status: 'pending',
    };

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO symptom_logs (
          id, student_id, log_date, symptoms_json, cramps_severity,
          iron_rich_food_today, tea_after_meals, hemoglobin, doctor_suggestion,
          created_at, updated_at, sync_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        symptomLog.id,
        symptomLog.student_id,
        symptomLog.log_date,
        symptomLog.symptoms_json,
        symptomLog.cramps_severity,
        symptomLog.iron_rich_food_today,
        symptomLog.tea_after_meals,
        symptomLog.hemoglobin,
        symptomLog.doctor_suggestion,
        symptomLog.created_at,
        symptomLog.updated_at,
      );

      await db.runAsync(
        `INSERT INTO screenings (
          id, student_id, reported_symptoms_json, medical_history, hemoglobin,
          dietary_habit, iron_intake, nutritional_patterns, lifestyle_notes,
          risk_level, contributing_factors_json, screened_on, updated_at, sync_status
        ) VALUES (?, ?, ?, 'Student self check-in', ?, 'Mixed', ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        screeningId,
        input.studentId,
        symptomLog.symptoms_json,
        input.hemoglobin,
        input.ironIntake,
        input.teaAfterMeals ? 'Tea/coffee right after meals' : 'Standard meals',
        `Cramps: ${input.crampsSeverity}`,
        input.riskLevel,
        JSON.stringify(input.contributingFactors),
        screenedOn,
        ts,
      );

      await enqueueSyncAndAudit(db, {
        entityType: 'symptom_logs',
        entityId: symptomLog.id,
        operation: 'insert',
        payload: { symptomLog, screeningId, riskLevel: input.riskLevel },
        auditAction: 'student_symptoms_and_screening_saved',
        actorId: input.studentId,
      });
    });

    return { symptomLog, screeningId };
  },

  async loadStudentTrackerSnapshot(
    studentId: string,
    dbOverride?: SQLiteAdapter,
  ): Promise<StudentTrackerSnapshot> {
    const db = dbOverride ?? (await getDatabase());

    const [studentRow, baseline, periodLogs, symptomLogs, screenings] =
      await Promise.all([
        db.getFirstAsync<{
          id: string;
          external_id: string | null;
          full_name: string;
          age: number;
          class_section: string;
          school_name: string;
          guardian_contact: string | null;
        }>('SELECT * FROM students WHERE id = ? LIMIT 1', studentId),
        db.getFirstAsync<MenstrualBaselineRow>(
          `SELECT * FROM menstrual_baselines
           WHERE student_id = ?
           ORDER BY updated_at DESC
           LIMIT 1`,
          studentId,
        ),
        db.getAllAsync<PeriodLogRow>(
          `SELECT * FROM period_logs
           WHERE student_id = ?
           ORDER BY start_date DESC, created_at DESC
           LIMIT 12`,
          studentId,
        ),
        db.getAllAsync<SymptomLogRow>(
          `SELECT * FROM symptom_logs
           WHERE student_id = ?
           ORDER BY log_date DESC, created_at DESC
           LIMIT 12`,
          studentId,
        ),
        db.getAllAsync<{
          id: string;
          student_id: string;
          risk_level: string;
          contributing_factors_json: string;
          hemoglobin: number | null;
          screened_on: string;
          updated_at: string;
        }>(
          `SELECT id, student_id, risk_level, contributing_factors_json, hemoglobin, screened_on, updated_at
           FROM screenings
           WHERE student_id = ?
           ORDER BY updated_at DESC
           LIMIT 12`,
          studentId,
        ),
      ]);

    const screeningHistory: StudentScreeningHistoryRow[] = screenings.map(
      (sc) => ({
        id: sc.id,
        student_id: sc.student_id,
        risk_level: (sc.risk_level as RiskLevel) || 'Low',
        contributing_factors: safeParseList(sc.contributing_factors_json),
        hemoglobin: sc.hemoglobin ?? null,
        screened_on: sc.screened_on,
        updated_at: sc.updated_at,
      }),
    );

    const latestScreening = screeningHistory[0];
    const latestSymptoms = symptomLogs[0];
    const latestPeriod = periodLogs[0];

    const student: StudentRecord | null = studentRow
      ? {
          id: studentRow.id,
          externalId: studentRow.external_id ?? studentRow.id.slice(0, 6),
          name: studentRow.full_name,
          age: studentRow.age,
          classSection: studentRow.class_section,
          school: studentRow.school_name,
          guardianContact: studentRow.guardian_contact ?? 'Not provided',
          lastPeriodDate:
            latestPeriod?.start_date ?? baseline?.lmp_date ?? 'Not recorded',
          cycleLengthDays: baseline?.cycle_length_days ?? 28,
          periodDurationDays:
            latestPeriod?.duration_days ?? baseline?.period_duration_days ?? 5,
          flow:
            (latestPeriod?.flow as StudentRecord['flow']) ??
            ((baseline?.flow as StudentRecord['flow']) || 'Normal'),
          irregularPeriods: Boolean(
            baseline?.irregular_periods || latestPeriod?.missed_90_days,
          ),
          menstrualSymptoms: safeParseList(
            baseline?.menstrual_symptoms_json ?? null,
          ),
          reportedSymptoms: latestSymptoms
            ? safeParseList(latestSymptoms.symptoms_json)
            : [],
          medicalHistory: 'Student self-tracked',
          hemoglobin: latestScreening?.hemoglobin ?? null,
          dietaryHabit: 'Mixed',
          ironIntake:
            (latestSymptoms?.iron_rich_food_today as StudentRecord['ironIntake']) ??
            'Weekly',
          nutritionalPatterns: latestSymptoms?.tea_after_meals
            ? 'Tea/coffee right after meals'
            : 'Balanced',
          lifestyleNotes: latestPeriod
            ? `Missed school days: ${latestPeriod.missed_school_days}`
            : 'Active tracking',
          riskLevel: latestScreening?.risk_level ?? 'Low',
          contributingFactors:
            latestScreening?.contributing_factors ?? [
              'No screening submitted yet',
            ],
          screenedOn: latestScreening?.screened_on ?? 'Not screened yet',
        }
      : null;

    return {
      student,
      baseline,
      periodLogs,
      symptomLogs,
      screeningHistory,
    };
  },
};
