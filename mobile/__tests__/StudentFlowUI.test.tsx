import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { RecordPeriodScreen } from '../src/screens/student/RecordPeriodScreen';
import { SymptomTrackerScreen } from '../src/screens/student/SymptomTrackerScreen';
import { HealthReportsScreen } from '../src/screens/clinical/HealthReportsScreen';
import { closeDatabase, initDatabase } from '../src/db/database';
import { useClinicalStore } from '../src/store/useClinicalStore';
import { useAppStore } from '../src/store/useAppStore';
import { INITIAL_REPORTS, INITIAL_STUDENTS } from '../src/db/seedData';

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
      activeStudentId: INITIAL_STUDENTS[0].id,
      students: INITIAL_STUDENTS,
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
    const ananya = INITIAL_STUDENTS[0];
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
      reports: INITIAL_REPORTS,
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
