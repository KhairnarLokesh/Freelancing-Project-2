import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CheckCircle2 } from 'lucide-react-native';
import type { RiskLevel, RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { RiskBadge } from '../../components/RiskBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';
import { useClinicalStore } from '../../store/useClinicalStore';
import { usePreInfoStore } from '../../store/usePreInfoStore';

export const MyRiskAssessmentScreen: React.FC = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const activeUser = useAppStore((s) => s.activeUser);
  const studentDraft = usePreInfoStore((s) => s.studentDraft);
  const activeStudentId = useClinicalStore((s) => s.activeStudentId);
  const students = useClinicalStore((s) => s.students);
  const studentScreeningHistory = useClinicalStore(
    (s) => s.studentScreeningHistory,
  );

  const student = activeStudentId
    ? students.find((s) => s.id === activeStudentId)
    : students.find(
        (s) =>
          (studentDraft?.studentId && s.externalId === studentDraft.studentId) ||
          (activeUser?.identifier &&
            s.name.toLowerCase() === activeUser.identifier.toLowerCase()),
      );

  const latest = studentScreeningHistory[0];
  const hasAssessment = Boolean(latest || student);
  const displayLevel: RiskLevel | null =
    latest?.risk_level ?? student?.riskLevel ?? null;
  const screenedDate = latest?.screened_on ?? student?.screenedOn ?? null;
  const factors =
    latest?.contributing_factors ?? student?.contributingFactors ?? [];

  const historyRows =
    studentScreeningHistory.length > 0
      ? studentScreeningHistory.map((item) => ({
          id: item.id,
          date: item.screened_on,
          level: item.risk_level,
        }))
      : student
        ? [
            {
              id: 'latest',
              date: student.screenedOn,
              level: student.riskLevel,
            },
          ]
        : [];

  return (
    <BerryHeaderLayout
      title="My Risk Assessment"
      subtitle={
        screenedDate
          ? `Latest screening | ${screenedDate}`
          : 'No screening recorded yet'
      }
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="my-risk-update-symptoms-btn"
          label="Update Symptoms & Re-check"
          onPress={() => navigation.navigate('SymptomTracker')}
        />
      }
    >
      <View style={styles.resultCard}>
        <Text style={styles.sectionLabel}>Your result</Text>
        {hasAssessment && displayLevel ? (
          <>
            <RiskBadge level={displayLevel} suffix=" Risk" />
            <Text style={styles.advisory}>
              {displayLevel === 'High'
                ? 'Please share this with your parent, teacher, or health worker at the nearest PHC. Preliminary screening only — not a medical diagnosis.'
                : displayLevel === 'Medium'
                  ? 'Extra monitoring and iron-rich meals are advised. Preliminary screening only — not a medical diagnosis.'
                  : 'No major anemia risk signs right now. Keep eating iron-rich foods and logging your cycles.'}
            </Text>
          </>
        ) : (
          <Text style={styles.advisory}>
            No wellness check or screening has been logged yet. Tap &quot;Update Symptoms &amp; Re-check&quot; below to run a check.
          </Text>
        )}
      </View>

      {factors.length > 0 ? (
        <View style={styles.historyCard}>
          <Text style={styles.cardTitle}>What was noticed</Text>
          {factors.map((f, idx) => (
            <View key={idx} style={styles.factorRow}>
              <CheckCircle2 size={15} color={colors.primary} />
              <Text style={styles.factorText}>{f}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.historyCard}>
        <Text style={styles.cardTitle}>History</Text>
        {historyRows.length > 0 ? (
          historyRows.map((item) => (
            <View key={item.id} style={styles.historyRow}>
              <Text style={styles.historyDate}>{item.date}</Text>
              <RiskBadge level={item.level} />
            </View>
          ))
        ) : (
          <Text style={styles.advisory}>No past screenings available.</Text>
        )}
      </View>

      <View style={styles.guidanceCard}>
        <Text style={styles.cardTitle}>Guidance</Text>
        <Text style={styles.guidanceText}>
          Eat iron-rich foods (palak, chana, dal, jaggery, dates) with lemon or amla, drink enough water, and record your period each month.
        </Text>
      </View>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  resultCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  advisory: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
  historyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  factorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  factorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textPrimary,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  historyDate: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  guidanceCard: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  guidanceText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
