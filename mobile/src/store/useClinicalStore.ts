import { create } from 'zustand';
import type { RiskLevel } from '../types/navigation';
import { initDatabase } from '../db/database';
import { clinicalRepo } from '../db/repositories/clinicalRepo';
import { authService } from '../services/authService';
import { syncService } from '../services/syncService';
import { useAppStore } from './useAppStore';
import {
  generateDefaultStudentPin,
  toStudentUsername,
} from '../utils/authIdentifiers';
import {
  studentTrackerRepo,
  type RecordPeriodInput,
  type StudentTrackerSnapshot,
} from '../db/repositories/studentTrackerRepo';
import { knowMoreRepo } from '../db/repositories/knowMoreRepo';
import { dispatchKnowMoreMessage } from '../features/know-more/services/responseDispatcher';
import {
  generateUuidV4,
  nowIsoUtc,
  type MenstrualBaselineRow,
  type PeriodLogRow,
  type StudentScreeningHistoryRow,
  type SymptomLogRow,
} from '../db/types';
import {
  FAQ_ANSWERS,
  type AssignedSchool,
  type DietaryHabit,
  type FollowUpItem,
  type HealthReportItem,
  type IronIntake,
  type KnowMoreMessage,
  type ManagedUser,
  type MenstrualFlow,
  type StudentRecord,
  type SyncPendingItem,
} from '../db/seedData';

export type {
  AccountStatus,
  AssignedSchool,
  DietaryHabit,
  FollowUpItem,
  FollowUpStatus,
  HealthReportItem,
  IronIntake,
  KnowMoreMessage,
  ManagedUser,
  MenstrualFlow,
  StudentRecord,
  SyncPendingItem,
} from '../db/seedData';

export interface StudentWizardDraft {
  name: string;
  studentId: string;
  studentUsername: string;
  studentPin: string;
  age: string;
  className: string;
  section: string;
  school: string;
  guardianContact: string;
  lastPeriodDate: string;
  cycleLengthDays: string;
  periodDurationDays: string;
  flow: MenstrualFlow;
  irregularPeriods: boolean;
  menstrualSymptoms: string[];
  reportedSymptoms: string[];
  medicalHistory: string;
  hemoglobin: string;
  dietaryHabit: DietaryHabit;
  ironIntake: IronIntake;
  nutritionalPatterns: string;
  lifestyleNotes: string;
}

export interface ProvisionedStudentCredentials {
  studentId: string;
  fullName: string;
  username: string;
  pin: string;
  schoolName: string;
}

const DEFAULT_WIZARD_DRAFT: StudentWizardDraft = {
  name: '',
  studentId: '',
  studentUsername: '',
  studentPin: '',
  age: '',
  className: '',
  section: '',
  school: '',
  guardianContact: '',
  lastPeriodDate: '',
  cycleLengthDays: '28',
  periodDurationDays: '5',
  flow: 'Normal',
  irregularPeriods: false,
  menstrualSymptoms: [],
  reportedSymptoms: [],
  medicalHistory: 'None reported',
  hemoglobin: '',
  dietaryHabit: 'Mixed',
  ironIntake: 'Weekly',
  nutritionalPatterns: '',
  lifestyleNotes: '',
};

/**
 * Deterministic preliminary anemia screening evaluator (runs locally offline).
 * Never imputes missing hemoglobin; enforces clinical red-flag safety floor.
 */
export function evaluateLocalRisk(draft: {
  flow: MenstrualFlow;
  irregularPeriods: boolean;
  reportedSymptoms: string[];
  ironIntake: IronIntake;
  hemoglobin: number | null;
  durationDays?: number;
  padEvery2Hrs?: boolean;
  largeClots?: boolean;
  suddenFlooding?: boolean;
  missed90Days?: boolean;
  teaAfterMeals?: boolean;
}): { riskLevel: RiskLevel; contributingFactors: string[] } {
  const factors: string[] = [];
  let score = 0;

  if (draft.hemoglobin !== null) {
    if (draft.hemoglobin < 8.0) {
      factors.push(`Measured Hb < 8.0 g/dL (${draft.hemoglobin} g/dL)`);
      score += 5;
    } else if (draft.hemoglobin < 11.0) {
      factors.push(`Low Hemoglobin (${draft.hemoglobin} g/dL)`);
      score += 3;
    } else if (draft.hemoglobin < 12.0) {
      factors.push(`Borderline Hemoglobin (${draft.hemoglobin} g/dL)`);
      score += 1;
    }
  } else {
    factors.push('Hemoglobin not recorded');
  }

  if (draft.flow === 'Heavy') {
    factors.push('Heavy menstrual flow');
    score += 2;
  }
  if ((draft.durationDays ?? 0) > 7) {
    factors.push(`Prolonged bleeding (${draft.durationDays} days)`);
    score += 2;
  }
  if (draft.padEvery2Hrs) {
    factors.push('Soaked pad changed every 1–2 hours');
    score += 2;
  }
  if (draft.largeClots) {
    factors.push('Large blood clots during period');
    score += 1;
  }
  if (draft.suddenFlooding) {
    factors.push('Sudden flooding of menstrual blood');
    score += 1;
  }
  if (draft.missed90Days) {
    factors.push('Missed period for more than 90 days');
    score += 2;
  } else if (draft.irregularPeriods) {
    factors.push('Irregular menstrual cycles');
    score += 1;
  }
  if (draft.reportedSymptoms.length >= 2) {
    factors.push(
      `${draft.reportedSymptoms.slice(0, 2).join(' and ')} reported`,
    );
    score += 2;
  } else if (draft.reportedSymptoms.length === 1) {
    factors.push(`${draft.reportedSymptoms[0]} reported`);
    score += 1;
  }

  if (draft.ironIntake === 'Rarely') {
    factors.push('Low iron-rich food intake');
    score += 2;
  }
  if (draft.teaAfterMeals) {
    factors.push('Tea/coffee right after meals');
    score += 1;
  }

  const severeRedFlag =
    (draft.hemoglobin !== null && draft.hemoglobin < 8.0) ||
    (draft.padEvery2Hrs && (draft.largeClots || draft.suddenFlooding)) ||
    (draft.flow === 'Heavy' &&
      draft.reportedSymptoms.includes('Breathlessness') &&
      draft.reportedSymptoms.includes('Pale skin'));

  const riskLevel: RiskLevel =
    severeRedFlag || score >= 5
      ? 'High'
      : score >= 2
        ? 'Medium'
        : 'Low';

  if (factors.length === 0) {
    factors.push('No major anemia risk indicators reported');
  }

  return { riskLevel, contributingFactors: factors };
}

function formatTodayDisplay(): string {
  const now = new Date();
  const day = String(now.getDate()).padStart(2, '0');
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${day} ${months[now.getMonth()] ?? 'Dec'} ${now.getFullYear()}`;
}

function persistInBackground(task: () => Promise<void>): void {
  void initDatabase()
    .then(task)
    .catch(() => undefined);
}

interface ClinicalState {
  hydrated: boolean;
  students: StudentRecord[];
  followUps: FollowUpItem[];
  reports: HealthReportItem[];
  pendingSyncItems: SyncPendingItem[];
  syncedCount: number;
  lastSyncLabel: string;
  managedUsers: ManagedUser[];
  assignedSchools: AssignedSchool[];
  knowMoreMessages: KnowMoreMessage[];
  knowMoreLoading: boolean;
  knowMoreHistoryLoaded: boolean;
  activeStudentId: string | null;
  studentBaseline: MenstrualBaselineRow | null;
  studentPeriodLogs: PeriodLogRow[];
  studentSymptomLogs: SymptomLogRow[];
  studentScreeningHistory: StudentScreeningHistoryRow[];
  wizardDraft: StudentWizardDraft;
  lastProvisionedCredentials: ProvisionedStudentCredentials | null;

  hydrateFromDb: () => Promise<void>;
  clearLastProvisionedCredentials: () => void;
  setActiveStudentId: (studentId: string | null) => void;
  loadStudentTracker: (studentId?: string) => Promise<StudentTrackerSnapshot | null>;
  recordStudentPeriod: (
    input: Omit<RecordPeriodInput, 'studentId'> & { studentId?: string },
  ) => Promise<PeriodLogRow | null>;
  logStudentSymptomsAndAssess: (input: {
    studentId?: string;
    symptoms: string[];
    crampsSeverity: 'None' | 'Mild' | 'Moderate' | 'Severe';
    ironIntake: IronIntake;
    teaAfterMeals: boolean;
    hemoglobin: number | null;
  }) => Promise<RiskLevel>;
  updateWizardDraft: (patch: Partial<StudentWizardDraft>) => void;
  resetWizardDraft: (defaultSchool?: string) => void;
  saveWizardStudent: () => StudentRecord;
  rerunAssessment: (studentId: string) => RiskLevel;
  addFollowUpForStudent: (studentId: string) => void;
  markFollowUpDone: (followUpId: string) => void;
  addFollowUpNote: (followUpId: string, note: string) => void;
  generateReportForStudent: (studentId?: string) => HealthReportItem;
  loadKnowMoreHistory: (ownerUid?: string) => Promise<void>;
  sendKnowMoreMessage: (
    text: string,
    isOfflineOverride?: boolean,
  ) => Promise<void>;
  clearKnowMoreHistory: (ownerUid?: string) => Promise<void>;
  askKnowMore: (question: string, isOffline: boolean) => void;
  syncManagedUsersFromCloud: () => Promise<{
    ok: boolean;
    count: number;
    message: string;
  }>;
  approveUser: (userId: string) => void;
  toggleBlockUser: (userId: string) => void;
  assignUserScope: (userId: string, assignment: string) => void;
}

export const useClinicalStore = create<ClinicalState>((set, get) => ({
  hydrated: false,
  students: [],
  followUps: [],
  reports: [],
  pendingSyncItems: [],
  syncedCount: 0,
  lastSyncLabel: 'never',
  managedUsers: [],
  assignedSchools: [],
  knowMoreMessages: [],
  knowMoreLoading: false,
  knowMoreHistoryLoaded: false,
  activeStudentId: null,
  studentBaseline: null,
  studentPeriodLogs: [],
  studentSymptomLogs: [],
  studentScreeningHistory: [],
  wizardDraft: { ...DEFAULT_WIZARD_DRAFT },
  lastProvisionedCredentials: null,

  clearLastProvisionedCredentials: () =>
    set({ lastProvisionedCredentials: null }),

  hydrateFromDb: async () => {
    try {
      await initDatabase();
      const snapshot = await clinicalRepo.loadClinicalSnapshot();
      const schoolMap = new Map<string, number>();
      for (const st of snapshot.students) {
        schoolMap.set(st.school, (schoolMap.get(st.school) ?? 0) + 1);
      }
      const derivedSchools: AssignedSchool[] = Array.from(
        schoolMap.entries(),
      ).map(([name, studentCount], idx) => ({
        id: `sch-${idx + 1}`,
        name,
        studentCount,
      }));
      const currentActive =
        get().activeStudentId ?? snapshot.students[0]?.id ?? null;
      const tracker = currentActive
        ? await studentTrackerRepo
            .loadStudentTrackerSnapshot(currentActive)
            .catch(() => null)
        : null;
      const ownerUid = useAppStore.getState().activeUser?.uid ?? 'guest';
      const savedMessages = await knowMoreRepo
        .getRecentMessages(ownerUid)
        .catch(() => []);
      const mappedMessages: KnowMoreMessage[] = savedMessages.map((m) => ({
        id: m.id,
        sender: m.sender,
        text: m.message_text,
        intent: m.intent ?? undefined,
        mode: (m.response_mode as KnowMoreMessage['mode']) ?? undefined,
        sourceAttribution: m.source_attribution ?? undefined,
        followUpQuestion: m.follow_up_question ?? undefined,
        isSafetyEscalation: m.is_safety_escalation === 1,
        createdAt: m.created_at,
      }));
      set({
        hydrated: true,
        students: snapshot.students,
        followUps: snapshot.followUps,
        reports: snapshot.reports,
        managedUsers: snapshot.managedUsers,
        assignedSchools: derivedSchools,
        pendingSyncItems: snapshot.pendingSyncItems,
        syncedCount: snapshot.syncedCount,
        lastSyncLabel: snapshot.lastSyncLabel,
        activeStudentId: currentActive,
        studentBaseline: tracker?.baseline ?? null,
        studentPeriodLogs: tracker?.periodLogs ?? [],
        studentSymptomLogs: tracker?.symptomLogs ?? [],
        studentScreeningHistory: tracker?.screeningHistory ?? [],
        knowMoreMessages: mappedMessages,
        knowMoreHistoryLoaded: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setActiveStudentId: (studentId) => {
    set({ activeStudentId: studentId });
    if (studentId) {
      void get().loadStudentTracker(studentId);
    }
  },

  loadStudentTracker: async (studentIdOverride) => {
    const targetId =
      studentIdOverride ?? get().activeStudentId ?? get().students[0]?.id;
    if (!targetId) return null;
    try {
      await initDatabase();
      const tracker =
        await studentTrackerRepo.loadStudentTrackerSnapshot(targetId);
      set((state) => ({
        activeStudentId: targetId,
        studentBaseline: tracker.baseline,
        studentPeriodLogs: tracker.periodLogs,
        studentSymptomLogs: tracker.symptomLogs,
        studentScreeningHistory: tracker.screeningHistory,
        students: tracker.student
          ? state.students.some((s) => s.id === tracker.student!.id)
            ? state.students.map((s) =>
                s.id === tracker.student!.id ? tracker.student! : s,
              )
            : [tracker.student!, ...state.students]
          : state.students,
      }));
      return tracker;
    } catch {
      return null;
    }
  },

  recordStudentPeriod: async (input) => {
    const targetId =
      input.studentId ?? get().activeStudentId ?? get().students[0]?.id;
    if (!targetId) return null;
    try {
      await initDatabase();
      const saved = await studentTrackerRepo.savePeriodLog({
        ...input,
        studentId: targetId,
      });
      const tracker =
        await studentTrackerRepo.loadStudentTrackerSnapshot(targetId);
      set((state) => ({
        activeStudentId: targetId,
        studentBaseline: tracker.baseline,
        studentPeriodLogs: tracker.periodLogs,
        studentSymptomLogs: tracker.symptomLogs,
        studentScreeningHistory: tracker.screeningHistory,
        students: tracker.student
          ? state.students.map((s) =>
              s.id === targetId ? tracker.student! : s,
            )
          : state.students,
        pendingSyncItems: [
          {
            id: generateUuidV4(),
            label: `Period logged (${input.startDate})`,
            status: 'Waiting',
          },
          ...state.pendingSyncItems,
        ],
      }));
      return saved;
    } catch {
      return null;
    }
  },

  logStudentSymptomsAndAssess: async (input) => {
    const state = get();
    const targetId =
      input.studentId ?? state.activeStudentId ?? state.students[0]?.id;
    const latestPeriod = state.studentPeriodLogs[0];
    const student = state.students.find((s) => s.id === targetId);

    const { riskLevel, contributingFactors } = evaluateLocalRisk({
      flow:
        (latestPeriod?.flow as MenstrualFlow) ?? student?.flow ?? 'Normal',
      irregularPeriods: Boolean(
        state.studentBaseline?.irregular_periods || latestPeriod?.missed_90_days,
      ),
      reportedSymptoms: input.symptoms,
      ironIntake: input.ironIntake,
      hemoglobin: input.hemoglobin,
      durationDays:
        latestPeriod?.duration_days ??
        state.studentBaseline?.period_duration_days ??
        undefined,
      padEvery2Hrs: Boolean(latestPeriod?.pad_every_2hrs),
      largeClots: Boolean(latestPeriod?.large_clots),
      suddenFlooding: Boolean(latestPeriod?.sudden_flooding),
      missed90Days: Boolean(latestPeriod?.missed_90_days),
      teaAfterMeals: input.teaAfterMeals,
    });

    if (!targetId) return riskLevel;

    try {
      await initDatabase();
      await studentTrackerRepo.saveSymptomAndScreening({
        studentId: targetId,
        symptoms: input.symptoms,
        crampsSeverity: input.crampsSeverity,
        ironIntake: input.ironIntake,
        teaAfterMeals: input.teaAfterMeals,
        hemoglobin: input.hemoglobin,
        riskLevel,
        contributingFactors,
      });

      const tracker =
        await studentTrackerRepo.loadStudentTrackerSnapshot(targetId);

      set((prev) => ({
        activeStudentId: targetId,
        studentBaseline: tracker.baseline,
        studentPeriodLogs: tracker.periodLogs,
        studentSymptomLogs: tracker.symptomLogs,
        studentScreeningHistory: tracker.screeningHistory,
        students: tracker.student
          ? prev.students.map((s) =>
              s.id === targetId ? tracker.student! : s,
            )
          : prev.students,
        pendingSyncItems: [
          {
            id: generateUuidV4(),
            label: `Symptom & wellness check (${riskLevel} Risk)`,
            status: 'Waiting',
          },
          ...prev.pendingSyncItems,
        ],
      }));
    } catch {
      // Non-fatal in preview environments without native SQLite
    }

    return riskLevel;
  },

  updateWizardDraft: (patch) =>
    set((s) => ({
      wizardDraft: { ...s.wizardDraft, ...patch },
    })),

  resetWizardDraft: (defaultSchool) =>
    set((s) => {
      const activeUser = useAppStore.getState().activeUser;
      const inheritedSchool =
        defaultSchool ?? activeUser?.schoolName ?? activeUser?.schoolId ?? '';
      return {
        wizardDraft: {
          ...DEFAULT_WIZARD_DRAFT,
          studentId: String(1001 + s.students.length),
          school: inheritedSchool,
        },
      };
    }),

  saveWizardStudent: () => {
    const { wizardDraft, students, pendingSyncItems } = get();
    const activeUser = useAppStore.getState().activeUser;
    const inheritedSchool =
      wizardDraft.school.trim() ||
      activeUser?.schoolName ||
      activeUser?.schoolId ||
      'Z.P. High School';
    const parsedHb = wizardDraft.hemoglobin.trim()
      ? Number(wizardDraft.hemoglobin.trim())
      : null;
    const validHb =
      parsedHb !== null && Number.isFinite(parsedHb) ? parsedHb : null;

    const { riskLevel, contributingFactors } = evaluateLocalRisk({
      flow: wizardDraft.flow,
      irregularPeriods: wizardDraft.irregularPeriods,
      reportedSymptoms: wizardDraft.reportedSymptoms,
      ironIntake: wizardDraft.ironIntake,
      hemoglobin: validHb,
    });

    const externalId =
      wizardDraft.studentId.trim() || String(1070 + students.length);
    const fullName = wizardDraft.name.trim() || 'New Student';
    const guardianContact = wizardDraft.guardianContact.trim() || 'Not provided';
    const username = (
      wizardDraft.studentUsername.trim() || toStudentUsername(fullName, externalId)
    )
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    const rawPin = wizardDraft.studentPin.trim();
    const pin =
      rawPin.length >= 6
        ? rawPin
        : generateDefaultStudentPin(guardianContact, externalId);

    const newStudent: StudentRecord = {
      id: generateUuidV4(),
      externalId,
      name: fullName,
      age: Number(wizardDraft.age) || 14,
      classSection: `${wizardDraft.className.trim() || '8'}-${wizardDraft.section.trim() || 'B'}`,
      school: wizardDraft.school.trim() || 'School not specified',
      guardianContact: wizardDraft.guardianContact.trim() || 'Not provided',
      lastPeriodDate: wizardDraft.lastPeriodDate.trim() || 'Not recorded',
      cycleLengthDays: Number(wizardDraft.cycleLengthDays) || 28,
      periodDurationDays: Number(wizardDraft.periodDurationDays) || 5,
      flow: wizardDraft.flow,
      irregularPeriods: wizardDraft.irregularPeriods,
      menstrualSymptoms: wizardDraft.menstrualSymptoms,
      reportedSymptoms: wizardDraft.reportedSymptoms,
      medicalHistory: wizardDraft.medicalHistory.trim() || 'None reported',
      hemoglobin: validHb,
      dietaryHabit: wizardDraft.dietaryHabit,
      ironIntake: wizardDraft.ironIntake,
      nutritionalPatterns:
        wizardDraft.nutritionalPatterns.trim() || 'Not specified',
      lifestyleNotes: wizardDraft.lifestyleNotes.trim() || 'None',
      riskLevel,
      contributingFactors,
      screenedOn: formatTodayDisplay(),
    };

    set({
      students: [newStudent, ...students],
      lastProvisionedCredentials: {
        studentId: newStudent.id,
        fullName: newStudent.name,
        username,
        pin,
        schoolName: inheritedSchool,
      },
      pendingSyncItems: [
        {
          id: generateUuidV4(),
          label: `New student: ${newStudent.name}`,
          status: 'Waiting',
        },
        ...pendingSyncItems,
      ],
      wizardDraft: {
        ...DEFAULT_WIZARD_DRAFT,
        studentId: String(1066 + students.length),
        school: inheritedSchool,
      },
    });

    persistInBackground(async () => {
      await clinicalRepo.saveStudentWithBaselineAndScreening(newStudent);
      await authService.provisionStudentAccount({
        fullName: newStudent.name,
        studentId: newStudent.externalId,
        username,
        pin,
        classSection: newStudent.classSection,
        schoolName: inheritedSchool,
        schoolId: activeUser?.schoolId,
        guardianContact: newStudent.guardianContact,
        studentRecordId: newStudent.id,
      });
    });

    return newStudent;
  },

  rerunAssessment: (studentId) => {
    const student = get().students.find((s) => s.id === studentId);
    if (!student) return 'Low';
    const { riskLevel, contributingFactors } = evaluateLocalRisk({
      flow: student.flow,
      irregularPeriods: student.irregularPeriods,
      reportedSymptoms: student.reportedSymptoms,
      ironIntake: student.ironIntake,
      hemoglobin: student.hemoglobin,
    });
    const updatedStudent: StudentRecord = {
      ...student,
      riskLevel,
      contributingFactors,
    };

    set((state) => ({
      students: state.students.map((s) =>
        s.id === studentId ? updatedStudent : s,
      ),
      pendingSyncItems: [
        {
          id: generateUuidV4(),
          label: `Risk screening: ${updatedStudent.name} (${riskLevel})`,
          status: 'Waiting',
        },
        ...state.pendingSyncItems,
      ],
    }));

    persistInBackground(() => clinicalRepo.appendScreening(updatedStudent));
    return riskLevel;
  },

  addFollowUpForStudent: (studentId) => {
    const { students, followUps, pendingSyncItems } = get();
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    if (
      followUps.some(
        (f) => f.studentId === studentId && f.status !== 'Completed',
      )
    ) {
      return;
    }
    const newItem: FollowUpItem = {
      id: generateUuidV4(),
      studentId: student.id,
      studentName: student.name,
      riskLevel: student.riskLevel,
      action:
        student.riskLevel === 'High'
          ? 'Refer to PHC'
          : 'Re-screen in 4 weeks',
      dueDate: 'Due 15 Dec',
      status: 'Pending',
      notes: [],
    };
    set({
      followUps: [newItem, ...followUps],
      pendingSyncItems: [
        {
          id: generateUuidV4(),
          label: `Follow-up: ${student.name}`,
          status: 'Waiting',
        },
        ...pendingSyncItems,
      ],
    });

    persistInBackground(() => clinicalRepo.insertFollowUp(newItem));
  },

  markFollowUpDone: (followUpId) => {
    set((state) => ({
      followUps: state.followUps.map((f) =>
        f.id === followUpId ? { ...f, status: 'Completed' } : f,
      ),
      pendingSyncItems: [
        {
          id: generateUuidV4(),
          label: 'Follow-up marked Completed',
          status: 'Waiting',
        },
        ...state.pendingSyncItems,
      ],
    }));

    persistInBackground(() =>
      clinicalRepo.updateFollowUpStatus(followUpId, 'Completed'),
    );
  },

  addFollowUpNote: (followUpId, note) => {
    if (!note.trim()) return;
    const target = get().followUps.find((f) => f.id === followUpId);
    const updatedNotes = [...(target?.notes ?? []), note.trim()];

    set((state) => ({
      followUps: state.followUps.map((f) =>
        f.id === followUpId ? { ...f, notes: updatedNotes } : f,
      ),
      pendingSyncItems: [
        {
          id: generateUuidV4(),
          label: 'Follow-up note updated',
          status: 'Waiting',
        },
        ...state.pendingSyncItems,
      ],
    }));

    persistInBackground(() =>
      clinicalRepo.updateFollowUpNotes(followUpId, updatedNotes),
    );
  },

  generateReportForStudent: (studentId) => {
    const { students, reports, pendingSyncItems } = get();
    const student = studentId
      ? students.find((s) => s.id === studentId)
      : undefined;

    const todayLabel = formatTodayDisplay();
    const newReport: HealthReportItem = student
      ? {
          id: generateUuidV4(),
          title: student.name,
          subtitle: `Screened ${student.screenedOn}`,
          studentId: student.id,
          riskLevel: student.riskLevel,
          createdAt: todayLabel,
          summaryText: `Student ID: ${student.externalId} | Class ${student.classSection} | ${student.school}\nMenstrual: Last period ${student.lastPeriodDate}, ${student.cycleLengthDays}d cycle, ${student.periodDurationDays}d duration, ${student.flow} flow\nSymptoms: ${student.reportedSymptoms.join(', ') || 'None'}\nNutrition: ${student.dietaryHabit} diet, iron-rich food ${student.ironIntake}\nHemoglobin: ${student.hemoglobin !== null ? `${student.hemoglobin} g/dL` : 'Not recorded'}\nRisk Category: ${student.riskLevel} Risk\nDisclaimer: Preliminary screening indicator only — not a medical diagnosis.`,
        }
      : {
          id: generateUuidV4(),
          title: 'School Screening Summary',
          subtitle: `Generated ${todayLabel}`,
          createdAt: todayLabel,
          summaryText: `Total local student profiles: ${students.length}\nHigh Risk: ${students.filter((s) => s.riskLevel === 'High').length}\nMedium Risk: ${students.filter((s) => s.riskLevel === 'Medium').length}\nLow Risk: ${students.filter((s) => s.riskLevel === 'Low').length}\nDisclaimer: Preliminary screening summary only.`,
        };

    set({
      reports: [newReport, ...reports],
      pendingSyncItems: [
        {
          id: generateUuidV4(),
          label: `Report: ${newReport.title}`,
          status: 'Waiting',
        },
        ...pendingSyncItems,
      ],
    });

    persistInBackground(() => clinicalRepo.insertReport(newReport));
    return newReport;
  },

  syncManagedUsersFromCloud: async () => {
    const res = await syncService.fetchRemoteUsersForAdmin();
    await get().hydrateFromDb();
    return res;
  },

  loadKnowMoreHistory: async (ownerUidOverride) => {
    const ownerUid =
      ownerUidOverride ?? useAppStore.getState().activeUser?.uid ?? 'guest';
    try {
      await initDatabase();
      await knowMoreRepo.ensureFaqsSeeded();
      const rows = await knowMoreRepo.getRecentMessages(ownerUid);
      set({
        knowMoreMessages: rows.map((m) => ({
          id: m.id,
          sender: m.sender,
          text: m.message_text,
          intent: m.intent ?? undefined,
          mode: (m.response_mode as KnowMoreMessage['mode']) ?? undefined,
          sourceAttribution: m.source_attribution ?? undefined,
          followUpQuestion: m.follow_up_question ?? undefined,
          isSafetyEscalation: m.is_safety_escalation === 1,
          createdAt: m.created_at,
        })),
        knowMoreHistoryLoaded: true,
      });
    } catch {
      set({ knowMoreHistoryLoaded: true });
    }
  },

  sendKnowMoreMessage: async (text, isOfflineOverride) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const appState = useAppStore.getState();
    const ownerUid = appState.activeUser?.uid ?? 'guest';
    const language = appState.language ?? 'en';
    const isOffline =
      typeof isOfflineOverride === 'boolean'
        ? isOfflineOverride
        : appState.isOffline;

    const userMsg: KnowMoreMessage = {
      id: generateUuidV4(),
      sender: 'user',
      text: trimmed,
      createdAt: nowIsoUtc(),
    };

    set((state) => ({
      knowMoreMessages: [...state.knowMoreMessages, userMsg],
      knowMoreLoading: true,
    }));

    persistInBackground(async () => {
      await knowMoreRepo.saveMessage({
        id: userMsg.id,
        ownerUid,
        sender: 'user',
        messageText: userMsg.text,
        createdAt: userMsg.createdAt,
      });
    });

    try {
      await initDatabase().catch(() => undefined);
      const reply = await dispatchKnowMoreMessage({
        message: trimmed,
        language,
        isOffline,
      });

      const assistantMsg: KnowMoreMessage = {
        id: generateUuidV4(),
        sender: 'assistant',
        text: reply.text,
        intent: reply.intent,
        mode: reply.mode,
        sourceAttribution: reply.sourceAttribution,
        followUpQuestion: reply.followUpQuestion,
        isSafetyEscalation: reply.isSafetyEscalation,
        createdAt: nowIsoUtc(),
      };

      set((state) => ({
        knowMoreMessages: [...state.knowMoreMessages, assistantMsg],
        knowMoreLoading: false,
      }));

      persistInBackground(async () => {
        await knowMoreRepo.saveMessage({
          id: assistantMsg.id,
          ownerUid,
          sender: 'assistant',
          messageText: assistantMsg.text,
          intent: assistantMsg.intent,
          responseMode: assistantMsg.mode,
          sourceAttribution: assistantMsg.sourceAttribution,
          followUpQuestion: assistantMsg.followUpQuestion,
          isSafetyEscalation: assistantMsg.isSafetyEscalation,
          createdAt: assistantMsg.createdAt,
        });
      });
    } catch {
      set({ knowMoreLoading: false });
    }
  },

  clearKnowMoreHistory: async (ownerUidOverride) => {
    const ownerUid =
      ownerUidOverride ?? useAppStore.getState().activeUser?.uid ?? 'guest';
    set({ knowMoreMessages: [] });
    try {
      await initDatabase();
      await knowMoreRepo.clearMessages(ownerUid);
    } catch {
      // Non-fatal in test/preview environments
    }
  },

  askKnowMore: (question, isOffline) => {
    void get().sendKnowMoreMessage(question, isOffline);
  },

  approveUser: (userId) => {
    const target = get().managedUsers.find((u) => u.id === userId);
    if (!target) return;
    const hasExistingAssignment =
      Boolean(target.assignment.trim()) &&
      !target.assignment.toLowerCase().startsWith('awaiting');
    const updated: ManagedUser = {
      ...target,
      status: 'Active',
      assignment: hasExistingAssignment
        ? target.assignment
        : target.schoolId ?? 'Assigned',
    };
    set((state) => ({
      managedUsers: state.managedUsers.map((u) =>
        u.id === userId ? updated : u,
      ),
    }));
    persistInBackground(async () => {
      await clinicalRepo.updateManagedUser(updated);
      await syncService.pushAdminUserApproval(updated);
    });
  },

  toggleBlockUser: (userId) => {
    const target = get().managedUsers.find((u) => u.id === userId);
    if (!target) return;
    const updated: ManagedUser = {
      ...target,
      status: target.status === 'Blocked' ? 'Active' : 'Blocked',
      assignment: target.status === 'Blocked' ? 'Re-activated' : 'Suspended',
    };
    set((state) => ({
      managedUsers: state.managedUsers.map((u) =>
        u.id === userId ? updated : u,
      ),
    }));
    persistInBackground(async () => {
      await clinicalRepo.updateManagedUser(updated);
      await syncService.pushAdminUserApproval(updated);
    });
  },

  assignUserScope: (userId, assignment) => {
    const target = get().managedUsers.find((u) => u.id === userId);
    if (!target) return;
    const updated: ManagedUser = {
      ...target,
      assignment,
      status: 'Active',
    };
    set((state) => ({
      managedUsers: state.managedUsers.map((u) =>
        u.id === userId ? updated : u,
      ),
    }));
    persistInBackground(async () => {
      await clinicalRepo.updateManagedUser(updated);
      await syncService.pushAdminUserApproval(updated);
    });
  },
}));
