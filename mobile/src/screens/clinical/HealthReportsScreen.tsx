import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { FileText } from 'lucide-react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useClinicalStore } from '../../store/useClinicalStore';
import { useAppStore } from '../../store/useAppStore';
import type { RootStackParamList } from '../../types/navigation';

export const HealthReportsScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const activeUser = useAppStore((s) => s.activeUser);
  const reports = useClinicalStore((s) => s.reports);
  const students = useClinicalStore((s) => s.students);
  const activeStudentId = useClinicalStore((s) => s.activeStudentId);
  const generateReportForStudent = useClinicalStore(
    (s) => s.generateReportForStudent,
  );

  const isStudent = activeUser?.role === 'student';
  const resolvedStudentId = activeStudentId ?? students[0]?.id ?? null;

  const visibleReports = isStudent
    ? reports.filter(
        (r) => Boolean(r.studentId) && r.studentId === resolvedStudentId,
      )
    : reports;

  const handleGenerateNew = () => {
    const targetId = isStudent
      ? resolvedStudentId ?? undefined
      : students[0]?.id;
    const created = generateReportForStudent(targetId);
    navigation.navigate('ReportPreview', { reportId: created.id });
  };

  return (
    <BerryHeaderLayout
      title={isStudent ? 'My Health Reports' : 'Health Reports'}
      subtitle={
        isStudent
          ? 'Only your personal reports • stored offline'
          : 'PDF, stored offline'
      }
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="reports-generate-btn"
          label={isStudent ? 'Generate my report' : 'Generate new report'}
          onPress={handleGenerateNew}
        />
      }
    >
      <View style={styles.list}>
        {visibleReports.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              No personal reports yet. Tap &quot;Generate my report&quot; below to create your offline PDF summary.
            </Text>
          </View>
        ) : null}
        {visibleReports.map((report) => (
          <View key={report.id} style={styles.card}>
            <View style={styles.pdfIcon}>
              <FileText size={18} color={colors.primaryDark} />
              <Text style={styles.pdfTag}>PDF</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.reportTitle}>{report.title}</Text>
              <Text style={styles.reportSub}>{report.subtitle}</Text>
            </View>
            <Pressable
              testID={`open-report-${report.id}`}
              style={styles.openBtn}
              onPress={() =>
                navigation.navigate('ReportPreview', { reportId: report.id })
              }
            >
              <Text style={styles.openBtnText}>Open</Text>
            </Pressable>
          </View>
        ))}
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoText}>
          Each report includes Student info and ID, school and class, menstrual
          history, symptoms, nutrition, Hb if available, risk category,
          recommendations, screening date and consultation guidance.
        </Text>
      </View>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  list: {
    gap: spacing.sm + 2,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pdfIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfTag: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  reportTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  reportSub: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  openBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  openBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  infoCard: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.textSecondary,
  },
});
