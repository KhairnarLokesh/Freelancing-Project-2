import { closeDatabase, initDatabase } from '../src/db/database';
import { LATEST_SCHEMA_VERSION } from '../src/db/schema';
import { studentTrackerRepo } from '../src/db/repositories/studentTrackerRepo';
import { evaluateLocalRisk } from '../src/store/useClinicalStore';
import {
  getDoctorSuggestions,
  predictNextPeriod,
} from '../src/utils/cycleHelpers';

describe('Student Interactive Period & Symptom Tracker (Phase 2)', () => {
  beforeEach(async () => {
    await closeDatabase();
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('migrates SQLite to v2, stores student profile, period_logs, symptom_logs & screening', async () => {
    const db = await initDatabase();
    const versionRow = await db.getFirstAsync<{ user_version: number }>(
      'PRAGMA user_version;',
    );
    expect(versionRow?.user_version).toBe(LATEST_SCHEMA_VERSION);
    expect(LATEST_SCHEMA_VERSION).toBe(2);

    const studentId = await studentTrackerRepo.upsertStudentFromOnboarding(
      {
        externalId: 'STU-901',
        fullName: 'Meera Joshi',
        age: 15,
        classSection: '9-B',
        schoolName: 'Z.P. High School',
        guardianContact: '+91 9876543210',
      },
      db,
    );

    const period = await studentTrackerRepo.savePeriodLog(
      {
        studentId,
        startDate: '2026-12-01',
        durationDays: 8,
        flow: 'Heavy',
        padEvery2Hrs: true,
        largeClots: true,
        suddenFlooding: false,
        missed90Days: false,
        missedSchoolDays: 1,
      },
      db,
    );

    expect(period.flow).toBe('Heavy');
    expect(period.pad_every_2hrs).toBe(1);

    const { riskLevel, contributingFactors } = evaluateLocalRisk({
      flow: 'Heavy',
      irregularPeriods: true,
      reportedSymptoms: ['Fatigue', 'Dizziness'],
      ironIntake: 'Rarely',
      hemoglobin: null,
      durationDays: 8,
      padEvery2Hrs: true,
      largeClots: true,
      suddenFlooding: false,
      missed90Days: false,
      teaAfterMeals: true,
    });

    expect(riskLevel).toBe('High');
    expect(contributingFactors).toContain('Hemoglobin not recorded');
    expect(contributingFactors).toContain('Soaked pad changed every 1–2 hours');

    await studentTrackerRepo.saveSymptomAndScreening(
      {
        studentId,
        symptoms: ['Fatigue', 'Dizziness'],
        crampsSeverity: 'Moderate',
        ironIntake: 'Rarely',
        teaAfterMeals: true,
        hemoglobin: null,
        riskLevel,
        contributingFactors,
      },
      db,
    );

    const snapshot = await studentTrackerRepo.loadStudentTrackerSnapshot(
      studentId,
      db,
    );
    expect(snapshot.student?.name).toBe('Meera Joshi');
    expect(snapshot.periodLogs).toHaveLength(1);
    expect(snapshot.symptomLogs).toHaveLength(1);
    expect(snapshot.screeningHistory[0].risk_level).toBe('High');
    expect(snapshot.screeningHistory[0].hemoglobin).toBeNull();
  });

  it('computes cycle predictions and doctor suggestions accurately', () => {
    const predicted = predictNextPeriod({
      menarcheStarted: true,
      lmpDate: '2026-12-01',
      lmpUnknown: false,
      cycleLengthDays: 28,
      todayIso: '2026-12-09',
    });
    expect(predicted.status).toBe('predicted');
    expect(predicted.cycleDay).toBe(9);
    expect(predicted.daysUntilNext).toBe(20);

    const preMenarche = predictNextPeriod({
      menarcheStarted: false,
      lmpDate: null,
      lmpUnknown: true,
      cycleLengthDays: null,
    });
    expect(preMenarche.status).toBe('pre_menarche');

    const urgentTip = getDoctorSuggestions({
      flow: 'Heavy',
      padEvery2Hrs: true,
      largeClots: true,
    });
    expect(urgentTip.tone).toBe('urgent');

    const teaTip = getDoctorSuggestions({
      flow: 'Normal',
      teaAfterMeals: true,
    });
    expect(teaTip.tone).toBe('attention');
    expect(teaTip.title).toContain('tea');
  });
});
