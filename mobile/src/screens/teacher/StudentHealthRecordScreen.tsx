import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { KeyRound } from 'lucide-react-native';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { RiskBadge } from '../../components/RiskBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useClinicalStore } from '../../store/useClinicalStore';

type Props = NativeStackScreenProps<RootStackParamList, 'StudentHealthRecord'>;

export const StudentHealthRecordScreen: React.FC<Props> = ({
  navigation,
  route,
}) => {
  const students = useClinicalStore((s) => s.students);
  const rerunAssessment = useClinicalStore((s) => s.rerunAssessment);
  const generateReportForStudent = useClinicalStore(
    (s) => s.generateReportForStudent,
  );
  const lastProvisionedCredentials = useClinicalStore(
    (s) => s.lastProvisionedCredentials,
  );
  const clearLastProvisionedCredentials = useClinicalStore(
    (s) => s.clearLastProvisionedCredentials,
  );

  const student =
    students.find((s) => s.id === route.params.studentId) ?? students[0];

  if (!student) {
    return (
      <BerryHeaderLayout
        title="Health Record"
        subtitle="No student selected"
        onBack={() => navigation.goBack()}
      >
        <View style={styles.detailCard}>
          <Text style={styles.sectionLabel}>No student record found</Text>
          <Text style={styles.sectionValue}>
            Add or sync a student first to view their health record.
          </Text>
        </View>
      </BerryHeaderLayout>
    );
  }

  const initials = student.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <BerryHeaderLayout
      title="Health Record"
      subtitle={`${student.name} | ID ${student.externalId}`}
      onBack={() => navigation.goBack()}
      footer={
        <View style={styles.footerActions}>
          <PrimaryButton
            testID="record-run-risk-btn"
            label="Run risk assessment"
            onPress={() => {
              rerunAssessment(student.id);
              navigation.navigate('AIRiskAssessment', {
                studentId: student.id,
              });
            }}
          />
          <PrimaryButton
            testID="record-generate-report-btn"
            label="Generate report"
            variant="outlined"
            onPress={() => {
              const created = generateReportForStudent(student.id);
              navigation.navigate('ReportPreview', { reportId: created.id });
            }}
          />
        </View>
      }
    >
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <View style={styles.profileInfo}>
          <Text style={styles.name}>{student.name}</Text>
          <Text style={styles.meta}>
            Age {student.age} | Class {student.classSection} • {student.school}
          </Text>
        </View>
        <RiskBadge level={student.riskLevel} />
      </View>

      {lastProvisionedCredentials &&
      lastProvisionedCredentials.studentId === student.id ? (
        <View style={styles.loginSlipCard}>
          <View style={styles.slipHeader}>
            <KeyRound size={16} color={colors.primaryDark} />
            <Text style={styles.slipTitle}>Student Login Slip Created</Text>
            <Pressable
              testID="dismiss-login-slip-btn"
              onPress={clearLastProvisionedCredentials}
            >
              <Text style={styles.slipDismiss}>Hide</Text>
            </Pressable>
          </View>
          <Text style={styles.slipLine}>
            Username:{' '}
            <Text testID="provisioned-student-username" style={styles.slipBold}>
              {lastProvisionedCredentials.username}
            </Text>
          </Text>
          <Text style={styles.slipLine}>
            Temporary PIN:{' '}
            <Text testID="provisioned-student-pin" style={styles.slipBold}>
              {lastProvisionedCredentials.pin}
            </Text>
          </Text>
          <Text style={styles.slipHint}>
            Share this Username &amp; PIN with {lastProvisionedCredentials.fullName} so she can sign in under Login → Student and complete her cycle info.
          </Text>
        </View>
      ) : null}

      <View style={styles.detailCard}>
        <Text style={styles.sectionLabel}>Menstrual health</Text>
        <Text style={styles.sectionValue}>
          Last period: {student.lastPeriodDate} • Cycle {student.cycleLengthDays}{' '}
          days, {student.periodDurationDays} days, {student.flow.toLowerCase()}{' '}
          flow
        </Text>
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.sectionLabel}>Symptoms</Text>
        <Text style={styles.sectionValue}>
          {student.reportedSymptoms.join(', ') || 'None reported'}
        </Text>
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.sectionLabel}>Nutrition</Text>
        <Text style={styles.sectionValue}>
          {student.dietaryHabit} diet, iron-rich food{' '}
          {student.ironIntake.toLowerCase()}
          {student.nutritionalPatterns ? ` (${student.nutritionalPatterns})` : ''}
        </Text>
      </View>

      <View style={styles.detailCard}>
        <Text style={styles.sectionLabel}>Hemoglobin</Text>
        <Text style={styles.sectionValue}>
          {student.hemoglobin !== null
            ? `${student.hemoglobin} g/dL`
            : 'Not recorded'}
        </Text>
      </View>

      <Pressable
        onPress={() => navigation.navigate('MenstrualTracking')}
        style={styles.trackingLink}
      >
        <Text style={styles.trackingLinkText}>
          View class menstrual tracking →
        </Text>
      </Pressable>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  meta: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  detailCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: 4,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  sectionValue: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  trackingLink: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
  },
  trackingLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  footerActions: {
    gap: spacing.sm + 2,
  },
  loginSlipCard: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.primary,
    padding: spacing.md + 2,
    gap: 5,
  },
  slipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: 2,
  },
  slipTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  slipDismiss: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  slipLine: {
    fontSize: 14,
    color: colors.textPrimary,
  },
  slipBold: {
    fontWeight: '800',
    color: colors.primaryDark,
  },
  slipHint: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
  },
});
