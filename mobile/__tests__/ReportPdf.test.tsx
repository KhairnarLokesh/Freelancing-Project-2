import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { HealthReportItem, StudentRecord } from '../src/db/seedData';
import { buildReportPdfHtml } from '../src/utils/reportPdfTemplate';
import { ReportPreviewScreen } from '../src/screens/clinical/ReportPreviewScreen';
import { useClinicalStore } from '../src/store/useClinicalStore';
import { useAppStore } from '../src/store/useAppStore';

const FIXTURE_STUDENT: StudentRecord = {
  id: 's1',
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
  reportedSymptoms: ['Fatigue', 'Weakness'],
  medicalHistory: 'None reported',
  hemoglobin: null,
  dietaryHabit: 'Mixed',
  ironIntake: 'Rarely',
  nutritionalPatterns: 'Skips breakfast',
  lifestyleNotes: 'None',
  riskLevel: 'High',
  contributingFactors: ['Heavy menstrual flow', 'Hemoglobin not recorded'],
  screenedOn: '05 Dec 2026',
};

const FIXTURE_REPORT: HealthReportItem = {
  id: 'rep-fixture-1',
  title: 'Ananya Patil',
  subtitle: 'Screened 05 Dec 2026',
  studentId: 's1',
  riskLevel: 'High',
  createdAt: '05 Dec 2026',
  summaryText:
    'Student ID: 1042 | Class 8-B | Z.P. High School\nRisk Category: High Risk\nDisclaimer: Preliminary screening indicator only — not a medical diagnosis.',
};

describe('Offline PDF Report Generation (Phase 3)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useClinicalStore.setState({
      activeStudentId: 's1',
      students: [FIXTURE_STUDENT],
      reports: [FIXTURE_REPORT],
      studentBaseline: null,
      studentPeriodLogs: [],
      studentSymptomLogs: [],
    });
    useAppStore.setState({
      activeUser: {
        uid: 'u-teacher',
        identifier: 'teacher@school.edu',
        role: 'teacher',
        status: 'active',
      },
    });
  });

  test('buildReportPdfHtml formats NHM/WHO A4 sections and preserves null Hb without fabrication', () => {
    const students = useClinicalStore.getState().students;
    const reports = useClinicalStore.getState().reports;
    const studentWithoutHb = {
      ...students[0],
      hemoglobin: null,
    };

    const html = buildReportPdfHtml({
      report: reports[0],
      student: studentWithoutHb,
      redactPii: false,
    });

    expect(html).toContain('Sakhi Care');
    expect(html).toContain('Preliminary Screening');
    expect(html).toContain('Not recorded (never estimated)');
    expect(html).toContain('Student &amp; School Particulars');
    expect(html).toContain('Menstrual &amp; Heavy Bleeding Profile');
    expect(html).toContain('Symptoms &amp; Nutrition');
    expect(html).toContain('Personalized Guidance &amp; Follow-Up Plan');
    expect(html).not.toContain('Part A');
    expect(html).not.toContain('Part B');
    expect(html).toContain('PHC');
    expect(html).toContain('not a medical diagnosis');
    expect(html).toContain(studentWithoutHb.name);
    expect(html).not.toContain('http://');
    expect(html).not.toContain('https://');
  });

  test('buildReportPdfHtml masks student name and guardian phone when redactPii is true', () => {
    const student = useClinicalStore.getState().students[0];
    const report = useClinicalStore.getState().reports[0];

    const html = buildReportPdfHtml({
      report,
      student,
      redactPii: true,
    });

    expect(html).not.toContain(student.name);
    expect(html).not.toContain(student.guardianContact);
    expect(html).toContain(`Student #${student.externalId}`);
    expect(html).toContain('[Masked for privacy]');
  });

  test('ReportPreviewScreen toggles privacy redaction, collapses sections, and exports/prints PDF offline', async () => {
    const report = useClinicalStore.getState().reports[0];
    const student = useClinicalStore.getState().students[0];
    const navigation = {
      goBack: jest.fn(),
      navigate: jest.fn(),
    } as unknown as Parameters<typeof ReportPreviewScreen>[0]['navigation'];
    const route = {
      key: 'ReportPreview-1',
      name: 'ReportPreview' as const,
      params: { reportId: report.id },
    };

    const { getByTestId, queryByText } = await render(
      <ReportPreviewScreen navigation={navigation} route={route} />,
    );

    expect(queryByText(student.name)).toBeTruthy();

    // Privacy Redact Toggle
    await fireEvent.press(getByTestId('report-redact-toggle'));
    expect(queryByText(student.name)).toBeNull();
    expect(queryByText(`Student #${student.externalId}`)).toBeTruthy();

    // Collapsible Menstrual Profile Toggle
    expect(queryByText(student.lastPeriodDate)).toBeTruthy();
    await fireEvent.press(getByTestId('report-toggle-menstrual'));
    expect(queryByText(student.lastPeriodDate)).toBeNull();

    // Export / Share PDF via expo-print + expo-sharing
    await fireEvent.press(getByTestId('report-open-pdf-btn'));
    await waitFor(() => {
      expect(Print.printToFileAsync).toHaveBeenCalledTimes(1);
      expect(Sharing.isAvailableAsync).toHaveBeenCalledTimes(1);
      expect(Sharing.shareAsync).toHaveBeenCalledWith(
        'file:///mock-cache/sakhicare-report.pdf',
        expect.objectContaining({ mimeType: 'application/pdf' }),
      );
    });

    // System Print Viewer via expo-print
    await fireEvent.press(getByTestId('report-print-pdf-btn'));
    await waitFor(() => {
      expect(Print.printAsync).toHaveBeenCalledTimes(1);
    });
  });

  test('ReportPreviewScreen falls back to Print.printAsync when printToFileAsync fails', async () => {
    const report = useClinicalStore.getState().reports[0];
    const navigation = {
      goBack: jest.fn(),
      navigate: jest.fn(),
    } as unknown as Parameters<typeof ReportPreviewScreen>[0]['navigation'];
    const route = {
      key: 'ReportPreview-2',
      name: 'ReportPreview' as const,
      params: { reportId: report.id },
    };

    (Print.printToFileAsync as jest.Mock).mockRejectedValueOnce(
      new Error('WebView write failed'),
    );

    const { getByTestId } = await render(
      <ReportPreviewScreen navigation={navigation} route={route} />,
    );

    await fireEvent.press(getByTestId('report-open-pdf-btn'));
    await waitFor(() => {
      expect(Print.printToFileAsync).toHaveBeenCalledTimes(1);
      expect(Print.printAsync).toHaveBeenCalledTimes(1);
    });
  });
});
