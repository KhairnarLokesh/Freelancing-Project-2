import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { RecordPeriodScreen } from '../src/screens/student/RecordPeriodScreen';
import { SymptomTrackerScreen } from '../src/screens/student/SymptomTrackerScreen';
import { HealthReportsScreen } from '../src/screens/clinical/HealthReportsScreen';
import { closeDatabase, initDatabase } from '../src/db/database';
import { useClinicalStore } from '../src/store/useClinicalStore';
import { useAppStore } from '../src/store/useAppStore';
import type { HealthReportItem, StudentRecord } from '../src/db/seedData';

const TEST_STUDENT: StudentRecord = {
  id: '11111111-1111-4111-8111-111111111042',
  externalId: '1042',
  name: 'Ananya Patil',
  age: 14,
  classSection: '8-B',
  school: 'Z.P. High School',
  guardianContact: '+91 9823012345',
  lastPeriodDate: '12 Nov 2026',
  cycleLengthDays: 28,
  periodDurationDays: 5,
  flow: 'Heavy',
  irregularPeriods: true,
  menstrualSymptoms: ['Cramps'],
  reportedSymptoms: ['Fatigue'],
  medicalHistory: 'None reported',
  hemoglobin: null,
  dietaryHabit: 'Mixed',
  ironIntake: 'Rarely',
  nutritionalPatterns: 'Skips breakfast',
  lifestyleNotes: 'None',
  riskLevel: 'High',
  contributingFactors: ['Heavy menstrual flow'],
  screenedOn: '05 Dec 2026',
};

const TEST_REPORTS: HealthReportItem[] = [
  {
    id: 'rep-1',
    title: 'Ananya Patil',
    subtitle: 'Screened 05 Dec 2026',
    studentId: TEST_STUDENT.id,
    riskLevel: 'High',
    createdAt: '05 Dec 2026',
    summaryText: 'Student ID: 1042 | High Risk',
  },
  {
    id: 'rep-2',
    title: 'Class 8-B Screening Summary',
    subtitle: '05 Dec 2026',
    createdAt: '05 Dec 2026',
    summaryText: 'Summary',
  },
  {
    id: 'rep-3',
    title: 'Riya Kulkarni',
    subtitle: 'Screened 04 Dec 2026',
    studentId: 'other-student-id',
    riskLevel: 'Low',
    createdAt: '04 Dec 2026',
    summaryText: 'Other student',
  },
];

const mockNavigate = jest.fn();
const mockReplace = jest.fn();
const mockGoBack = jest.fn();

const mockNavigation = {
  navigate: mockNavigate,
  replace: mockReplace,
  goBack: mockGoBack,
} as never;

describe('Student Interactive Period & Symptom Screens (Phase 2)', () => {
  beforeEach(async () => {
    await closeDatabase();
    await initDatabase();
    jest.clearAllMocks();
    useClinicalStore.setState({
      activeStudentId: TEST_STUDENT.id,
      students: [TEST_STUDENT],
      studentPeriodLogs: [],
      studentSymptomLogs: [],
      studentScreeningHistory: [],
    });
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('shows live urgent doctor note on RecordPeriodScreen and saves to SQLite', async () => {
    const { getByTestId, getByText } = await render(
      <RecordPeriodScreen
        navigation={mockNavigation}
        route={{ key: 'rp', name: 'RecordPeriod' }}
      />,
    );

    await fireEvent.press(getByTestId('period-flow-heavy'));
    await fireEvent.press(getByTestId('q-pad-2hrs-yes'));
    await fireEvent.press(getByTestId('q-large-clots-yes'));

    expect(
      getByText(/Doctor Note: Please visit your health centre/i),
    ).toBeTruthy();

    await fireEvent.press(getByTestId('record-period-next-symptoms-btn'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('SymptomTracker');
      expect(useClinicalStore.getState().studentPeriodLogs.length).toBe(1);
    });
  });

  it('captures symptoms and tea habit on SymptomTrackerScreen and evaluates risk', async () => {
    const { getByTestId, getByText } = await render(
      <SymptomTrackerScreen
        navigation={mockNavigation}
        route={{ key: 'st', name: 'SymptomTracker' }}
      />,
    );

    await fireEvent.press(getByTestId('symptom-chip-fatigue'));
    await fireEvent.press(getByTestId('symptom-iron-rarely'));
    await fireEvent.press(getByTestId('symptom-tea-toggle'));

    expect(getByText(/Space tea & meals by 1 hour/i)).toBeTruthy();

    await fireEvent.press(getByTestId('symptom-save-assess-btn'));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('MyRiskAssessment');
      expect(useClinicalStore.getState().studentSymptomLogs.length).toBe(1);
      expect(useClinicalStore.getState().studentScreeningHistory.length).toBe(1);
    });
  });

  it('isolates HealthReportsScreen so a student never sees other students or school summaries', async () => {
    const ananya = TEST_STUDENT;
    useAppStore.setState({
      activeUser: {
        uid: 'stu-uid-1',
        identifier: ananya.name,
        role: 'student',
        status: 'active',
      },
    });
    useClinicalStore.setState({
      activeStudentId: ananya.id,
      reports: TEST_REPORTS,
    });

    const { queryByText, getByText } = await render(
      <NavigationContainer>
        <HealthReportsScreen />
      </NavigationContainer>,
    );

    expect(getByText('My Health Reports')).toBeTruthy();
    expect(getByText('Ananya Patil')).toBeTruthy();
    expect(queryByText('Riya Kulkarni')).toBeNull();
    expect(queryByText('Class 8-B Screening Summary')).toBeNull();
  });
});
