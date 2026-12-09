import React from 'react';
import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Firestore from 'firebase/firestore';
import NetInfo from '@react-native-community/netinfo';
import App from '../App';
import i18n from '../src/i18n';
import { closeDatabase } from '../src/db/database';
import { useAppStore } from '../src/store/useAppStore';
import { usePreInfoStore } from '../src/store/usePreInfoStore';
import { useClinicalStore } from '../src/store/useClinicalStore';

const mockDocs = (
  Firestore as unknown as { __mockDocs: Map<string, Record<string, unknown>> }
).__mockDocs;

async function navigateToRoleSelection(
  getByText: (text: string) => unknown,
  getByTestId: (id: string) => any,
) {
  await fireEvent.press(getByTestId('splash-container'));
  await waitFor(() => expect(getByText('Choose your language')).toBeTruthy());

  await fireEvent.press(getByTestId('language-continue-btn'));
  await waitFor(() => expect(getByText('Welcome to SakhiCare')).toBeTruthy());

  await fireEvent.press(getByTestId('welcome-register-btn'));
  await waitFor(() => expect(getByText('Who are you?')).toBeTruthy());
}

describe('SakhiCare Full 30-Screen Flows (Zero Demo Shortcuts)', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    mockDocs.clear();
    await closeDatabase();
    (NetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
    await act(async () => {
      await i18n.changeLanguage('en');
      useAppStore.setState({
        language: 'en',
        languageHydrated: false,
        isOffline: false,
        selectedRegisterRole: 'teacher',
        activeUser: null,
      });
      usePreInfoStore.getState().resetPreInfo();
      useClinicalStore.setState({
        hydrated: false,
        students: [],
        followUps: [],
        reports: [],
        managedUsers: [],
        assignedSchools: [],
        pendingSyncItems: [],
        syncedCount: 0,
        lastSyncLabel: 'never',
      });
      useClinicalStore.getState().resetWizardDraft();
    });
  });

  afterEach(async () => {
    cleanup();
    jest.useRealTimers();
    await closeDatabase();
  });

  it('routes Teacher Registration through Pending Approval gate -> Admin approval -> Teacher Dashboard and Add Student + Risk + Follow-up', async () => {
    const { getByText, getByTestId } = await render(<App />);

    await navigateToRoleSelection(getByText, getByTestId);
    await fireEvent.press(getByTestId('role-option-teacher'));
    await fireEvent.press(getByTestId('role-continue-btn'));

    await waitFor(() => expect(getByText('Teacher Registration')).toBeTruthy());
    await fireEvent.changeText(getByTestId('teacher-full-name'), 'Priya Deshmukh');
    await fireEvent.changeText(getByTestId('teacher-email'), 'priya@school.in');
    await fireEvent.changeText(getByTestId('teacher-mobile'), '+91 9823012310');
    await fireEvent.changeText(getByTestId('teacher-id'), 'T-2041');
    await fireEvent.changeText(getByTestId('teacher-school'), 'Z.P. High School');
    await fireEvent.changeText(getByTestId('teacher-password'), 'secret123');
    await fireEvent.press(getByTestId('teacher-reg-submit-btn'));

    // Admin Approval Gate
    await waitFor(() =>
      expect(getByText('Pending Admin Approval')).toBeTruthy(),
    );

    // Simulate Admin approving teacher in Firestore
    const teacherDoc = mockDocs.get('users/uid-priya@school.in') ?? {};
    mockDocs.set('users/uid-priya@school.in', {
      ...teacherDoc,
      status: 'active',
      schoolId: 'zp-high-school',
      assignedClasses: ['8-B', '9-A'],
    });

    await fireEvent.press(getByTestId('pending-check-status-btn'));

    // Screen 9: Teacher Dashboard
    await waitFor(() =>
      expect(getByText('Good morning, priya@school.in')).toBeTruthy(),
    );

    // Screens 11-14: Add Student 4-Step Wizard
    await fireEvent.press(getByTestId('teacher-add-student-btn'));
    await waitFor(() => expect(getByText('Student name')).toBeTruthy());
    await fireEvent.changeText(
      getByTestId('wizard-student-name'),
      'Kiran Deshmukh',
    );
    await fireEvent.press(getByTestId('add-student-info-next'));

    await waitFor(() =>
      expect(getByText('Last menstrual period date')).toBeTruthy(),
    );
    await fireEvent.press(getByTestId('add-student-menstrual-next'));

    await waitFor(() =>
      expect(getByText('Hemoglobin (g/dL), optional')).toBeTruthy(),
    );
    await fireEvent.press(getByTestId('add-student-health-next'));

    await waitFor(() => expect(getByText('Dietary habit')).toBeTruthy());
    await fireEvent.press(getByTestId('add-student-save-btn'));

    // Screen 15 -> 17 -> 18 -> 19
    await waitFor(() => expect(getByText('Health Record')).toBeTruthy());
    expect(getByText('Kiran Deshmukh')).toBeTruthy();

    await fireEvent.press(getByTestId('record-run-risk-btn'));
    await waitFor(() =>
      expect(getByText('Anemia Risk Assessment')).toBeTruthy(),
    );
    expect(
      getByText('Screening support only. This is not a medical diagnosis.'),
    ).toBeTruthy();

    await fireEvent.press(getByTestId('risk-view-recommendations-btn'));
    await waitFor(() => expect(getByText('Recommendations')).toBeTruthy());

    await fireEvent.press(getByTestId('recommendations-add-followup-btn'));
    await waitFor(() =>
      expect(getByText('Follow-up Management')).toBeTruthy(),
    );
  });

  it('routes Healthcare Registration through Pending Approval -> Admin activation -> Healthcare Dashboard and High-Risk queue', async () => {
    const { getByText, getByTestId } = await render(<App />);

    await navigateToRoleSelection(getByText, getByTestId);
    await fireEvent.press(getByTestId('role-option-healthcare_worker'));
    await fireEvent.press(getByTestId('role-continue-btn'));

    await waitFor(() =>
      expect(getByText('Healthcare Worker Registration')).toBeTruthy(),
    );
    await fireEvent.changeText(getByTestId('healthcare-full-name'), 'Dr. R. Kale');
    await fireEvent.changeText(getByTestId('healthcare-email'), 'rkale@phc.gov.in');
    await fireEvent.changeText(getByTestId('healthcare-mobile'), '+91 9823012322');
    await fireEvent.changeText(getByTestId('healthcare-worker-id'), 'HW-1084');
    await fireEvent.changeText(getByTestId('healthcare-organization'), 'PHC Karjat');
    await fireEvent.changeText(getByTestId('healthcare-password'), 'secret123');
    await fireEvent.changeText(
      getByTestId('healthcare-confirm-password'),
      'secret123',
    );
    await fireEvent.press(getByTestId('healthcare-reg-submit-btn'));

    await waitFor(() =>
      expect(getByText('Pending Admin Approval')).toBeTruthy(),
    );

    const hcwDoc = mockDocs.get('users/uid-rkale@phc.gov.in') ?? {};
    mockDocs.set('users/uid-rkale@phc.gov.in', {
      ...hcwDoc,
      status: 'active',
      schoolId: 'phc-karjat',
      assignedSchools: ['PHC Karjat'],
    });
    await fireEvent.press(getByTestId('pending-check-status-btn'));

    // Screen 26: Healthcare Dashboard -> Screen 27: High-Risk Students
    await waitFor(() =>
      expect(getByText('Healthcare Dashboard')).toBeTruthy(),
    );
    await fireEvent.press(getByTestId('hcw-review-high-risk-btn'));
    await waitFor(() => expect(getByText('High-Risk Students')).toBeTruthy());
  });

  it('runs Student-only Pre-Info P1-P4 and enters Student Dashboard + Know More', async () => {
    const { getByText, getByTestId } = await render(<App />);

    await navigateToRoleSelection(getByText, getByTestId);
    await fireEvent.press(getByTestId('role-option-student'));
    await fireEvent.press(getByTestId('role-continue-btn'));

    await waitFor(() => expect(getByText('Student Registration')).toBeTruthy());
    await fireEvent.changeText(getByTestId('student-full-name'), 'Ananya Patil');
    await fireEvent.changeText(getByTestId('student-id'), '1042');
    await fireEvent.changeText(getByTestId('student-class-section'), '8-B');
    await fireEvent.changeText(getByTestId('student-school'), 'Z.P. High School');
    await fireEvent.changeText(
      getByTestId('student-guardian-contact'),
      '+91 9823012345',
    );
    await fireEvent.changeText(getByTestId('student-password'), 'secret123');
    await fireEvent.press(getByTestId('student-reg-submit-btn'));

    await waitFor(() =>
      expect(getByText('How long does your period usually last?')).toBeTruthy(),
    );
    await fireEvent.press(getByTestId('p1-pre-menarche-radio'));
    await fireEvent.press(getByTestId('p1-continue-btn'));

    await waitFor(() => expect(getByText("You're all set!")).toBeTruthy());
    await fireEvent.press(getByTestId('p4-start-tracking-btn'));

    // Screen 24: Student Dashboard -> Screen 21: Know More
    await waitFor(() => expect(getByText('Hello, Ananya')).toBeTruthy());
    await fireEvent.press(getByTestId('student-ask-know-more-btn'));
    await waitFor(() => expect(getByText('Know More')).toBeTruthy());
    await fireEvent.press(getByTestId('know-more-topic-Anemia signs'));
    expect(
      getByText(
        'Common early signs include persistent tiredness, dizziness, pale inner eyelids or palms, headaches, and shortness of breath on climbing stairs.',
      ),
    ).toBeTruthy();
  });

  it('supports Firebase Admin Login -> Admin Dashboard -> live Firestore User Management approval', async () => {
    mockDocs.set('users/uid-admin@sakhicare.in', {
      uid: 'uid-admin@sakhicare.in',
      email: 'admin@sakhicare.in',
      fullName: 'SakhiCare Admin',
      role: 'admin',
      status: 'active',
      schoolId: 'zp-high-school',
      assignedClasses: [],
      assignedSchools: [],
      updatedAt: '2026-12-09T00:00:00.000Z',
    });
    mockDocs.set('users/uid-sunita', {
      uid: 'uid-sunita',
      email: 'sunita@school.in',
      fullName: 'Sunita Bhosale',
      role: 'teacher',
      status: 'pending',
      schoolId: null,
      schoolName: 'Z.P. High School',
      assignedClasses: [],
      assignedSchools: [],
      updatedAt: '2026-12-09T00:00:00.000Z',
    });

    const { getByText, getByTestId } = await render(<App />);

    await fireEvent.press(getByTestId('splash-container'));
    await waitFor(() => expect(getByText('Choose your language')).toBeTruthy());
    await fireEvent.press(getByTestId('language-continue-btn'));
    await waitFor(() => expect(getByText('Welcome to SakhiCare')).toBeTruthy());
    await fireEvent.press(getByTestId('welcome-login-btn'));

    await waitFor(() => expect(getByText('Welcome back')).toBeTruthy());
    await fireEvent.changeText(
      getByTestId('login-identifier-input'),
      'admin@sakhicare.in',
    );
    await fireEvent.changeText(getByTestId('login-password-input'), 'adminpass123');
    await fireEvent.press(getByTestId('login-submit-btn'));

    // Screen 29: Admin Dashboard -> Screen 30: User Management
    await waitFor(() => expect(getByText('Admin Dashboard')).toBeTruthy());
    await fireEvent.press(getByTestId('admin-module-users'));
    await waitFor(() => expect(getByText('User Management')).toBeTruthy());
    await waitFor(() => expect(getByText('Sunita Bhosale')).toBeTruthy());

    await fireEvent.press(getByTestId('approve-user-uid-sunita'));
    await waitFor(() =>
      expect(getByText('Teacher | Z.P. High School')).toBeTruthy(),
    );
  });
});
