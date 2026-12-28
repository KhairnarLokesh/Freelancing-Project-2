import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronRight } from 'lucide-react-native';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { useResponsiveLayout } from '../../theme/responsive';
import { OfflineTopBar } from '../../components/OfflineTopBar';
import { StatTile } from '../../components/StatTile';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';
import { useClinicalStore } from '../../store/useClinicalStore';

export const HealthcareDashboardScreen: React.FC = () => {
  const layout = useResponsiveLayout();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const activeUser = useAppStore((s) => s.activeUser);
  const students = useClinicalStore((s) => s.students);
  const assignedSchools = useClinicalStore((s) => s.assignedSchools);
  const followUps = useClinicalStore((s) => s.followUps);

  const highRiskCount = students.filter((s) => s.riskLevel === 'High').length;
  const medRiskCount = students.filter((s) => s.riskLevel === 'Medium').length;
  const pendingCount = followUps.filter((f) => f.status !== 'Completed').length;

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
        <Text style={styles.title} numberOfLines={1}>
          Healthcare Dashboard
        </Text>
        <Text style={styles.subtitle} numberOfLines={1} ellipsizeMode="tail">
          {activeUser?.identifier ?? 'Healthcare Worker'} |{' '}
          {assignedSchools.length} schools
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
        <View style={styles.kpiRow}>
          <StatTile
            value={highRiskCount}
            label="High risk"
            tone="high"
            onPress={() => navigation.navigate('HighRiskStudents')}
          />
          <StatTile value={medRiskCount} label="Medium risk" tone="medium" />
        </View>

        <View style={styles.kpiRow}>
          <StatTile
            value={pendingCount}
            label="Follow-ups due"
            tone="berry"
            onPress={() => navigation.navigate('FollowUpManagement')}
          />
          <StatTile value={assignedSchools.length} label="Schools assigned" />
        </View>

        <Text style={styles.sectionTitle}>Assigned schools</Text>
        <View style={styles.schoolsList}>
          {assignedSchools.length === 0 ? (
            <View style={styles.schoolCard}>
              <Text style={styles.schoolMeta}>
                No synced schools yet.
              </Text>
            </View>
          ) : (
            assignedSchools.map((school) => (
              <Pressable
                key={school.id}
                style={styles.schoolCard}
                onPress={() =>
                  navigation.navigate('ManageStudents', {
                    schoolFilter: school.name,
                  })
                }
              >
                <View style={styles.flex}>
                  <Text style={styles.schoolName}>{school.name}</Text>
                  <Text style={styles.schoolMeta}>
                    {school.studentCount} students
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.textSecondary} />
              </Pressable>
            ))
          )}
        </View>

        <PrimaryButton
          testID="hcw-review-high-risk-btn"
          label="Review high-risk students"
          onPress={() => navigation.navigate('HighRiskStudents')}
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
  berryHeader: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: radii.xl + 4,
    borderBottomRightRadius: radii.xl + 4,
    gap: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textOnPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textOnPrimaryMuted,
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
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },
  schoolsList: {
    gap: spacing.sm + 2,
  },
  schoolCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
    gap: 2,
  },
  schoolName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  schoolMeta: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});
