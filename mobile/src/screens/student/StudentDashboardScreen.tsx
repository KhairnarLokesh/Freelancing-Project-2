import React, { useEffect, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Activity,
  CalendarHeart,
  FileText,
  HeartPulse,
  Lightbulb,
  Settings,
  Sparkles,
  User,
} from 'lucide-react-native';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { useResponsiveLayout } from '../../theme/responsive';
import { OfflineTopBar } from '../../components/OfflineTopBar';
import { RiskBadge } from '../../components/RiskBadge';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';
import { usePreInfoStore } from '../../store/usePreInfoStore';
import { useClinicalStore } from '../../store/useClinicalStore';
import {
  formatReadableDate,
  getDoctorSuggestions,
  predictNextPeriod,
} from '../../utils/cycleHelpers';

export const StudentDashboardScreen: React.FC = () => {
  const layout = useResponsiveLayout();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const activeUser = useAppStore((s) => s.activeUser);
  const studentDraft = usePreInfoStore((s) => s.studentDraft);
  const preInfoLmp = usePreInfoStore((s) => s.lmpDate);
  const preInfoLmpUnknown = usePreInfoStore((s) => s.lmpUnknown);
  const preInfoCycleLength = usePreInfoStore((s) => s.cycleLengthDays);
  const preInfoMenarche = usePreInfoStore((s) => s.menarcheStarted);

  const activeStudentId = useClinicalStore((s) => s.activeStudentId);
  const students = useClinicalStore((s) => s.students);
  const studentBaseline = useClinicalStore((s) => s.studentBaseline);
  const studentPeriodLogs = useClinicalStore((s) => s.studentPeriodLogs);
  const studentSymptomLogs = useClinicalStore((s) => s.studentSymptomLogs);
  const studentScreeningHistory = useClinicalStore(
    (s) => s.studentScreeningHistory,
  );
  const loadStudentTracker = useClinicalStore((s) => s.loadStudentTracker);

  useEffect(() => {
    if (activeStudentId) {
      void loadStudentTracker(activeStudentId);
    }
  }, [activeStudentId, loadStudentTracker]);

  const activeStudent = activeStudentId
    ? students.find((s) => s.id === activeStudentId)
    : students.find(
        (s) =>
          (studentDraft?.studentId && s.externalId === studentDraft.studentId) ||
          (activeUser?.identifier &&
            s.name.toLowerCase() === activeUser.identifier.toLowerCase()),
      );

  const firstName =
    activeStudent?.name.split(' ')[0] ||
    studentDraft?.fullName.split(' ')[0] ||
    activeUser?.identifier.split(/[\s@]/)[0] ||
    'Student';

  const latestPeriod = studentPeriodLogs[0];
  const latestSymptoms = studentSymptomLogs[0];
  const latestScreening = studentScreeningHistory[0];

  const prediction = useMemo(
    () =>
      predictNextPeriod({
        menarcheStarted: studentBaseline
          ? studentBaseline.menarche_started === 1
          : preInfoMenarche,
        lmpDate:
          latestPeriod?.start_date ??
          studentBaseline?.lmp_date ??
          preInfoLmp,
        lmpUnknown: studentBaseline
          ? studentBaseline.lmp_unknown === 1
          : preInfoLmpUnknown,
        cycleLengthDays:
          studentBaseline?.cycle_length_days ?? preInfoCycleLength ?? 28,
      }),
    [
      studentBaseline,
      preInfoMenarche,
      latestPeriod,
      preInfoLmp,
      preInfoLmpUnknown,
      preInfoCycleLength,
    ],
  );

  const doctorTip = useMemo(() => {
    let symptoms: string[] = activeStudent?.reportedSymptoms ?? [];
    if (latestSymptoms?.symptoms_json) {
      try {
        const parsed = JSON.parse(latestSymptoms.symptoms_json);
        if (Array.isArray(parsed)) symptoms = parsed.map(String);
      } catch {
        // Ignore parse fallback
      }
    }
    return getDoctorSuggestions({
      flow: latestPeriod?.flow ?? activeStudent?.flow,
      durationDays: latestPeriod?.duration_days ?? activeStudent?.periodDurationDays,
      padEvery2Hrs: Boolean(latestPeriod?.pad_every_2hrs),
      largeClots: Boolean(latestPeriod?.large_clots),
      suddenFlooding: Boolean(latestPeriod?.sudden_flooding),
      missed90Days: Boolean(latestPeriod?.missed_90_days),
      symptoms,
      ironIntake:
        latestSymptoms?.iron_rich_food_today ?? activeStudent?.ironIntake,
      teaAfterMeals: Boolean(latestSymptoms?.tea_after_meals),
      hemoglobin: latestScreening?.hemoglobin ?? activeStudent?.hemoglobin ?? null,
    });
  }, [activeStudent, latestPeriod, latestSymptoms, latestScreening]);

  const displayedRisk =
    latestScreening?.risk_level ?? activeStudent?.riskLevel ?? null;
  const displayedScreenedOn =
    latestScreening?.screened_on ?? activeStudent?.screenedOn ?? null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View
        style={[
          styles.berryHeader,
          {
            paddingHorizontal: layout.horizontalPadding,
            paddingBottom: layout.headerPaddingBottom,
          },
        ]}
      >
        <OfflineTopBar
          variant="berry"
          rightAction={
            <Pressable
              accessibilityLabel="Settings"
              onPress={() => navigation.navigate('SettingsScreen')}
              style={styles.settingsBtn}
            >
              <Settings size={16} color={colors.textOnPrimary} />
            </Pressable>
          }
        />
        <Text style={styles.greeting} numberOfLines={1} ellipsizeMode="tail">
          Hello, {firstName}
        </Text>
        <Text style={styles.subGreeting} numberOfLines={1}>
          Cycle &amp; wellness tracker
        </Text>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Dynamic Cycle Prediction & Quick Actions Card */}
        <View testID="student-cycle-hero" style={styles.cycleCard}>
          <View style={styles.cycleTopRow}>
            <View style={styles.cycleIconCircle}>
              <CalendarHeart size={20} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cycleHeadline}>{prediction.headline}</Text>
              <Text style={styles.cycleSubline}>{prediction.subline}</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              testID="student-record-period-btn"
              onPress={() => navigation.navigate('RecordPeriod')}
              style={styles.primaryActionPill}
            >
              <CalendarHeart size={16} color={colors.textOnPrimary} />
              <Text
                style={styles.primaryActionText}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Record Period
              </Text>
            </Pressable>

            <Pressable
              testID="student-log-symptoms-btn"
              onPress={() => navigation.navigate('SymptomTracker')}
              style={styles.secondaryActionPill}
            >
              <HeartPulse size={16} color={colors.primaryDark} />
              <Text
                style={styles.secondaryActionText}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                Log Symptoms
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Live SQLite Wellness / Risk Card */}
        <Pressable
          testID="student-latest-risk-card"
          style={styles.summaryCard}
          onPress={() =>
            displayedRisk
              ? navigation.navigate('MyRiskAssessment')
              : navigation.navigate('SymptomTracker')
          }
        >
          <Text style={styles.cardLabel}>Latest wellness check</Text>
          {displayedRisk ? (
            <View style={styles.summaryRow}>
              <RiskBadge level={displayedRisk} suffix=" Risk" />
              <Text style={styles.dateText}>
                Checked on {displayedScreenedOn || 'Today'}
              </Text>
            </View>
          ) : (
            <Text style={styles.emptyCheckText}>
              Tap &quot;Log Symptoms&quot; for a quick check.
            </Text>
          )}
        </Pressable>

        {/* Recent Period / Symptom Activity Saved in SQLite */}
        {(latestPeriod || latestSymptoms) ? (
          <View testID="student-recent-logs-card" style={styles.logsCard}>
            <Text style={styles.cardLabel}>Saved on this device</Text>
            {latestPeriod ? (
              <Text style={styles.logLine}>
                Last period logged: {formatReadableDate(latestPeriod.start_date)} •{' '}
                {latestPeriod.duration_days} days • {latestPeriod.flow} flow
              </Text>
            ) : null}
            {latestSymptoms ? (
              <Text style={styles.logLine}>
                Latest check-in: {formatReadableDate(latestSymptoms.log_date)} •{' '}
                Iron food: {latestSymptoms.iron_rich_food_today}
              </Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.gridRows}>
          <View style={styles.gridRow}>
            <Pressable
              style={styles.tile}
              onPress={() => navigation.navigate('RecordPeriod')}
            >
              <User size={20} color={colors.primary} />
              <Text style={styles.tileLabel} numberOfLines={1}>
                Period log
              </Text>
            </Pressable>

            <Pressable
              style={styles.tile}
              onPress={() => navigation.navigate('MyRiskAssessment')}
            >
              <Activity size={20} color={colors.primary} />
              <Text style={styles.tileLabel} numberOfLines={1}>
                My risk
              </Text>
            </Pressable>
          </View>

          <View style={styles.gridRow}>
            <Pressable
              style={styles.tile}
              onPress={() =>
                navigation.navigate('Recommendations', {
                  riskLevel: displayedRisk ?? 'Low',
                })
              }
            >
              <Sparkles size={20} color={colors.primary} />
              <Text style={styles.tileLabel} numberOfLines={1}>
                Recommendations
              </Text>
            </Pressable>

            <Pressable
              style={styles.tile}
              onPress={() => navigation.navigate('HealthReports')}
            >
              <FileText size={20} color={colors.primary} />
              <Text style={styles.tileLabel} numberOfLines={1}>
                My reports
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.tipCard}>
          <View style={styles.tipHeader}>
            <Lightbulb size={18} color={colors.primaryDark} />
            <Text style={styles.tipTitle}>{doctorTip.title}</Text>
          </View>
          <Text style={styles.tipBody}>{doctorTip.message}</Text>
        </View>

        <PrimaryButton
          testID="student-ask-know-more-btn"
          label="Ask Know More"
          onPress={() => navigation.navigate('KnowMoreAssistant')}
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  flex: {
    flex: 1,
  },
  berryHeader: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radii.xl + 4,
    borderBottomRightRadius: radii.xl + 4,
    gap: 4,
  },
  settingsBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  subGreeting: {
    fontSize: 14,
    color: colors.textOnPrimaryMuted,
  },
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  cycleCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    padding: spacing.lg,
    gap: spacing.md,
  },
  cycleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cycleIconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cycleHeadline: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  cycleSubline: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.textSecondary,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  primaryActionPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
  },
  primaryActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  secondaryActionPill: {
    flex: 1,
    minHeight: 46,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  emptyCheckText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  logsCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    gap: 6,
  },
  logLine: {
    fontSize: 13,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  gridRows: {
    gap: spacing.sm + 2,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  tileLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  tipCard: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.xs + 2,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tipTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  tipBody: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textPrimary,
  },
});
