import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  FileDown,
  Printer,
  ShieldCheck,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RiskLevel, RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { RiskBadge } from '../../components/RiskBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useClinicalStore } from '../../store/useClinicalStore';
import { useAppStore } from '../../store/useAppStore';
import { buildReportPdfHtml } from '../../utils/reportPdfTemplate';

type Props = NativeStackScreenProps<RootStackParamList, 'ReportPreview'>;

export const ReportPreviewScreen: React.FC<Props> = ({ navigation, route }) => {
  const activeUser = useAppStore((s) => s.activeUser);
  const reports = useClinicalStore((s) => s.reports);
  const students = useClinicalStore((s) => s.students);
  const studentBaseline = useClinicalStore((s) => s.studentBaseline);
  const studentPeriodLogs = useClinicalStore((s) => s.studentPeriodLogs);
  const studentSymptomLogs = useClinicalStore((s) => s.studentSymptomLogs);

  const report =
    reports.find((r) => r.id === route.params.reportId) ?? reports[0];
  const student = report?.studentId
    ? students.find((s) => s.id === report.studentId) ?? null
    : null;

  const isStudentRole = activeUser?.role === 'student';

  const [redactPii, setRedactPii] = useState(false);
  const [showMenstrualSection, setShowMenstrualSection] = useState(true);
  const [showSymptomsSection, setShowSymptomsSection] = useState(true);
  const [busyMode, setBusyMode] = useState<'print' | 'share' | null>(null);

  const html = useMemo(() => {
    if (!report) return '';
    return buildReportPdfHtml({
      report,
      student,
      baseline: studentBaseline,
      periodLog: studentPeriodLogs[0] ?? null,
      symptomLog: studentSymptomLogs[0] ?? null,
      allStudents: students,
      redactPii,
    });
  }, [
    report,
    student,
    studentBaseline,
    studentPeriodLogs,
    studentSymptomLogs,
    students,
    redactPii,
  ]);

  if (!report) {
    return (
      <BerryHeaderLayout
        title="Report Preview"
        onBack={() => navigation.goBack()}
      >
        <View style={styles.card}>
          <Text style={styles.bodyText}>Report not found on this device.</Text>
        </View>
      </BerryHeaderLayout>
    );
  }

  const resolvedRisk: RiskLevel =
    report.riskLevel ?? student?.riskLevel ?? 'Low';

  const handleOpenPrintViewer = async () => {
    if (!html) {
      Alert.alert('PDF Error', 'Report content is empty.');
      return;
    }
    try {
      setBusyMode('print');
      if (typeof Print?.printAsync !== 'function') {
        throw new Error(
          'expo-print is not available in this Expo Go session. Restart Metro with "npx expo start -c" and reload the app.',
        );
      }
      await Print.printAsync({ html });
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      Alert.alert(
        'PDF Preview Unavailable',
        `Could not open the system PDF viewer (${detail}).`,
      );
    } finally {
      setBusyMode(null);
    }
  };

  const handleExportAndOpenPdf = async () => {
    if (!html) {
      Alert.alert('PDF Error', 'Report content is empty.');
      return;
    }
    try {
      setBusyMode('share');
      if (typeof Print?.printToFileAsync === 'function') {
        const { uri } = await Print.printToFileAsync({
          html,
          width: 595,
          height: 842,
          base64: false,
        });
        if (
          typeof Sharing?.isAvailableAsync === 'function' &&
          (await Sharing.isAvailableAsync())
        ) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Open or Save Sakhi Care PDF Report',
            UTI: 'com.adobe.pdf',
          });
          return;
        }
        Alert.alert('PDF Saved', `Generated PDF at:\n${uri}`);
        return;
      }

      if (typeof Print?.printAsync === 'function') {
        await Print.printAsync({ html });
        return;
      }

      throw new Error(
        'expo-print is not loaded. Restart Metro with "npx expo start -c" and reload Expo Go.',
      );
    } catch (primaryErr) {
      // Fallback: Android Expo Go's system PrintManager renders WebView HTML directly to "Save as PDF"
      if (typeof Print?.printAsync === 'function') {
        try {
          await Print.printAsync({ html });
          return;
        } catch (fallbackErr) {
          const fallbackMsg =
            fallbackErr instanceof Error
              ? fallbackErr.message
              : String(fallbackErr);
          Alert.alert(
            'PDF Export Error',
            `Could not generate PDF (${fallbackMsg}).`,
          );
          return;
        }
      }
      const primaryMsg =
        primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      Alert.alert(
        'PDF Export Error',
        `Could not generate the offline PDF file (${primaryMsg}).`,
      );
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <BerryHeaderLayout
      title={student ? 'Health Screening Report' : 'School Summary Report'}
      subtitle={`NHM / WHO Format • ${report.createdAt}`}
      onBack={() => navigation.goBack()}
      footer={
        <View style={styles.footerRow}>
          <PrimaryButton
            testID="report-open-pdf-btn"
            label={busyMode === 'share' ? 'Creating PDF...' : 'Open / Share PDF'}
            disabled={busyMode !== null}
            onPress={() => void handleExportAndOpenPdf()}
            style={styles.flexBtn}
          />
          <Pressable
            testID="report-print-pdf-btn"
            accessibilityLabel="Open Print Viewer"
            disabled={busyMode !== null}
            onPress={() => void handleOpenPrintViewer()}
            style={styles.printIconBtn}
          >
            <Printer size={20} color={colors.primaryDark} />
          </Pressable>
        </View>
      }
    >
      {/* Interactive Privacy Redaction Toggle */}
      {!isStudentRole ? (
        <Pressable
          testID="report-redact-toggle"
          onPress={() => setRedactPii((v) => !v)}
          style={[styles.privacyChip, redactPii && styles.privacyChipActive]}
        >
          {redactPii ? (
            <EyeOff size={16} color={colors.primaryDark} />
          ) : (
            <ShieldCheck size={16} color={colors.primary} />
          )}
          <Text style={styles.privacyText}>
            {redactPii
              ? 'Privacy Mode ON: Name & phone hidden in PDF (ID-only)'
              : 'Privacy Mode OFF: Tap to mask name & phone before sharing'}
          </Text>
        </Pressable>
      ) : null}

      {student ? (
        <>
          {/* Student Particulars */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Student Particulars</Text>
            <InfoRow
              label="Name"
              value={redactPii ? `Student #${student.externalId}` : student.name}
            />
            <InfoRow label="Student ID" value={student.externalId} />
            <InfoRow
              label="Age & Class"
              value={`${student.age} yrs • Class ${student.classSection}`}
            />
            <InfoRow label="School" value={student.school} />
            <InfoRow
              label="Guardian"
              value={redactPii ? '[Masked]' : student.guardianContact}
            />
          </View>

          {/* Risk + WHO Hb Reference */}
          <View style={styles.riskCard}>
            <View style={styles.riskHeaderRow}>
              <RiskBadge level={resolvedRisk} suffix=" Risk" />
              <View style={styles.hbPill}>
                <Text style={styles.hbPillText}>
                  Hb:{' '}
                  {student.hemoglobin !== null
                    ? `${student.hemoglobin} g/dL`
                    : 'Not recorded'}
                </Text>
              </View>
            </View>

            <View style={styles.whoRefBox}>
              <Text style={styles.whoRefText}>
                WHO Adolescent Girls (12–19 yrs): Normal ≥ 12.0 | Mild 11.0–11.9 | Moderate 8.0–10.9 | Severe &lt; 8.0 g/dL
              </Text>
            </View>

            {student.contributingFactors.map((factor, idx) => (
              <View key={idx} style={styles.factorRow}>
                <CheckCircle2 size={14} color={colors.primary} />
                <Text style={styles.factorText}>{factor}</Text>
              </View>
            ))}
          </View>

          {/* Interactive Collapsible Menstrual & HMB Section */}
          <View style={styles.card}>
            <Pressable
              testID="report-toggle-menstrual"
              onPress={() => setShowMenstrualSection((v) => !v)}
              style={styles.collapseHeader}
            >
              <Text style={styles.sectionTitle}>
                Menstrual &amp; Heavy Bleeding Profile
              </Text>
              {showMenstrualSection ? (
                <ChevronUp size={18} color={colors.primaryDark} />
              ) : (
                <ChevronDown size={18} color={colors.primaryDark} />
              )}
            </Pressable>
            {showMenstrualSection ? (
              <View style={styles.collapseBody}>
                <InfoRow label="Last Period" value={student.lastPeriodDate} />
                <InfoRow
                  label="Cycle / Duration"
                  value={`${student.cycleLengthDays}d cycle • ${student.periodDurationDays}d bleeding`}
                />
                <InfoRow label="Flow" value={student.flow} />
                <InfoRow
                  label="Irregular / >90d"
                  value={student.irregularPeriods ? 'Yes' : 'No'}
                />
                <InfoRow
                  label="School Impact"
                  value={student.lifestyleNotes}
                />
              </View>
            ) : null}
          </View>

          {/* Interactive Collapsible Symptoms & Nutrition */}
          <View style={styles.card}>
            <Pressable
              testID="report-toggle-symptoms"
              onPress={() => setShowSymptomsSection((v) => !v)}
              style={styles.collapseHeader}
            >
              <Text style={styles.sectionTitle}>
                Symptoms &amp; Nutrition
              </Text>
              {showSymptomsSection ? (
                <ChevronUp size={18} color={colors.primaryDark} />
              ) : (
                <ChevronDown size={18} color={colors.primaryDark} />
              )}
            </Pressable>
            {showSymptomsSection ? (
              <View style={styles.collapseBody}>
                <InfoRow
                  label="Symptoms"
                  value={student.reportedSymptoms.join(', ') || 'None reported'}
                />
                <InfoRow label="Diet" value={student.dietaryHabit} />
                <InfoRow label="Iron Foods" value={student.ironIntake} />
                <InfoRow label="Pattern" value={student.nutritionalPatterns} />
                <InfoRow label="Medical History" value={student.medicalHistory} />
              </View>
            ) : null}
          </View>

          {/* PHC Referral & Disclaimer */}
          <View style={styles.referralCard}>
            <View style={styles.refHeader}>
              <FileDown size={16} color={colors.primaryDark} />
              <Text style={styles.refTitle}>
                Follow-Up &amp; PHC Referral
              </Text>
            </View>
            <Text style={styles.bodyText}>
              {resolvedRisk === 'High'
                ? 'Priority Referral: Visit nearest PHC / ANM for confirmatory Hb testing and medical advice.'
                : resolvedRisk === 'Medium'
                  ? 'Follow-Up: Iron-rich diet + Vitamin C meals and re-screen in 4 weeks.'
                  : 'Routine Wellness: Continue balanced meals and monthly cycle tracking.'}
            </Text>
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{report.title}</Text>
          <Text style={styles.bodyText}>{report.summaryText}</Text>
        </View>
      )}

      <View style={styles.disclaimerBox}>
        <AlertTriangle size={15} color={colors.warning} />
        <Text style={styles.disclaimerText}>
          Preliminary screening report only — not a medical diagnosis. Tap &quot;Open / Share PDF&quot; to export, or tap the printer button to preview &amp; Save as PDF.
        </Text>
      </View>
    </BerryHeaderLayout>
  );
};

const InfoRow: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoVal}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  footerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  flexBtn: {
    flex: 1,
  },
  printIconBtn: {
    width: 52,
    height: 52,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTinted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  privacyChipActive: {
    backgroundColor: colors.surfaceTinted,
    borderColor: colors.primary,
  },
  privacyText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  collapseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  collapseBody: {
    gap: spacing.xs + 2,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBlush,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: 3,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  infoVal: {
    flex: 1,
    textAlign: 'right',
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  riskCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  riskHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  hbPill: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  hbPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  whoRefBox: {
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  whoRefText: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  factorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  factorText: {
    flex: 1,
    fontSize: 13,
    color: colors.textPrimary,
  },
  referralCard: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  refHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  refTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textPrimary,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningBg,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: colors.warning,
    fontWeight: '600',
  },
});
