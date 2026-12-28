import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Activity,
  BookOpen,
  CalendarHeart,
  ClipboardList,
  FileHeart,
  Plus,
  RefreshCw,
} from 'lucide-react-native';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { useResponsiveLayout } from '../../theme/responsive';
import { OfflineTopBar } from '../../components/OfflineTopBar';
import { PrimaryButton } from '../../components/PrimaryButton';
import { StatTile } from '../../components/StatTile';
import { useAppStore } from '../../store/useAppStore';
import { useClinicalStore } from '../../store/useClinicalStore';

export const TeacherDashboardScreen: React.FC = () => {
  const layout = useResponsiveLayout();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const activeUser = useAppStore((s) => s.activeUser);
  const students = useClinicalStore((s) => s.students);
  const followUps = useClinicalStore((s) => s.followUps);
  const pendingSyncItems = useClinicalStore((s) => s.pendingSyncItems);
  const lastSyncLabel = useClinicalStore((s) => s.lastSyncLabel);
  const resetWizardDraft = useClinicalStore((s) => s.resetWizardDraft);

  const totalStudents = students.length;
  const screenedCount = students.length;
  const lowCount = students.filter((s) => s.riskLevel === 'Low').length;
  const medCount = students.filter((s) => s.riskLevel === 'Medium').length;
  const highCount = students.filter((s) => s.riskLevel === 'High').length;
  const pendingFollowUps = followUps.filter(
    (f) => f.status !== 'Completed',
  ).length;

  const firstHighRisk =
    students.find((s) => s.riskLevel === 'High') ?? students[0];
  const displayName = activeUser?.identifier ?? 'Teacher';
  const initials = displayName
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'T';

  const handleAddNewStudent = () => {
    resetWizardDraft();
    navigation.navigate('AddStudentInfo');
  };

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
        <OfflineTopBar variant="berry" />
        <View style={styles.profileRow}>
          <View style={styles.profileText}>
            <Text style={styles.greeting} numberOfLines={1} ellipsizeMode="tail">
              Good morning, {displayName}
            </Text>
            <Text style={styles.subGreeting} numberOfLines={1}>
              {activeUser?.schoolId ?? 'School not assigned'} | Teacher
            </Text>
          </View>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: layout.horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.kpiGrid}>
          <StatTile
            value={totalStudents}
            label="Total students"
            onPress={() => navigation.navigate('ManageStudents')}
          />
          <StatTile value={screenedCount} label="Screened" tone="berry" />
        </View>

        <View style={styles.kpiGrid}>
          <StatTile
            value={lowCount}
            label="Low risk"
            tone="low"
            onPress={() =>
              navigation.navigate('ManageStudents', { initialRisk: 'Low' })
            }
          />
          <StatTile
            value={medCount}
            label="Medium risk"
            tone="medium"
            onPress={() =>
              navigation.navigate('ManageStudents', { initialRisk: 'Medium' })
            }
          />
          <StatTile
            value={highCount}
            label="High risk"
            tone="high"
            onPress={() =>
              navigation.navigate('ManageStudents', { initialRisk: 'High' })
            }
          />
        </View>

        <View style={styles.kpiGrid}>
          <StatTile
            value={pendingFollowUps}
            label="Pending follow-ups"
            tone="berry"
            onPress={() => navigation.navigate('FollowUpManagement')}
          />
        </View>

        <PrimaryButton
          testID="teacher-add-student-btn"
          label="+ Add new student"
          onPress={handleAddNewStudent}
        />

        <Text style={styles.sectionTitle}>Quick access</Text>
        <View style={styles.quickRows}>
          <View style={styles.quickRow}>
            <Pressable
              testID="quick-health-records"
              style={styles.quickCard}
              onPress={() => navigation.navigate('ManageStudents')}
            >
              <FileHeart size={20} color={colors.primary} />
              <Text style={styles.quickLabel} numberOfLines={1}>
                Health records
              </Text>
            </Pressable>

            <Pressable
              testID="quick-risk-assessment"
              style={styles.quickCard}
              onPress={() => {
                if (firstHighRisk) {
                  navigation.navigate('AIRiskAssessment', {
                    studentId: firstHighRisk.id,
                  });
                } else {
                  navigation.navigate('ManageStudents');
                }
              }}
            >
              <Activity size={20} color={colors.primary} />
              <Text style={styles.quickLabel} numberOfLines={1}>
                Risk assessment
              </Text>
            </Pressable>
          </View>

          <View style={styles.quickRow}>
            <Pressable
              testID="quick-follow-ups"
              style={styles.quickCard}
              onPress={() => navigation.navigate('FollowUpManagement')}
            >
              <ClipboardList size={20} color={colors.primary} />
              <Text style={styles.quickLabel} numberOfLines={1}>
                Follow-ups
              </Text>
            </Pressable>

            <Pressable
              testID="quick-know-more"
              style={styles.quickCard}
              onPress={() => navigation.navigate('KnowMoreAssistant')}
            >
              <BookOpen size={20} color={colors.primary} />
              <Text style={styles.quickLabel} numberOfLines={1}>
                Know More
              </Text>
            </Pressable>
          </View>
        </View>

        <Pressable
          testID="teacher-menstrual-tracking-link"
          style={styles.trackingBanner}
          onPress={() => navigation.navigate('MenstrualTracking')}
        >
          <CalendarHeart size={20} color={colors.primaryDark} />
          <View style={styles.flex}>
            <Text style={styles.trackingTitle}>Menstrual Tracking</Text>
            <Text style={styles.trackingSub}>
              Cycle regularity & recent entries
            </Text>
          </View>
          <Plus size={16} color={colors.primaryDark} />
        </Pressable>

        <Pressable
          testID="teacher-sync-status-link"
          style={styles.syncRow}
          onPress={() => navigation.navigate('SynchronizationStatus')}
        >
          <RefreshCw size={16} color={colors.primaryDark} />
          <Text style={styles.syncText}>
            Synced {lastSyncLabel} • {pendingSyncItems.length} waiting
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  berryHeader: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    borderBottomLeftRadius: radii.xl + 4,
    borderBottomRightRadius: radii.xl + 4,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  profileText: {
    flex: 1,
    gap: 2,
  },
  greeting: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  subGreeting: {
    fontSize: 13,
    color: colors.textOnPrimaryMuted,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    backgroundColor: '#FFF0F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.xl,
    gap: spacing.md + 2,
    paddingBottom: spacing.xxl,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  quickRows: {
    gap: spacing.sm + 2,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  quickCard: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  quickLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  trackingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
  },
  flex: {
    flex: 1,
  },
  trackingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  trackingSub: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  syncRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  syncText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primaryDark,
  },
});
