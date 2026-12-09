import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { PrimaryButton } from '../../components/PrimaryButton';
import { OfflineTopBar } from '../../components/OfflineTopBar';
import { useAppStore } from '../../store/useAppStore';
import { usePreInfoStore } from '../../store/usePreInfoStore';
import { useClinicalStore } from '../../store/useClinicalStore';
import { initDatabase } from '../../db/database';
import { studentTrackerRepo } from '../../db/repositories/studentTrackerRepo';

type Props = NativeStackScreenProps<
  RootStackParamList,
  'StudentPreInfoComplete'
>;

export const PreInfoCompleteScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const activeUser = useAppStore((s) => s.activeUser);
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);
  const studentDraft = usePreInfoStore((s) => s.studentDraft);
  const commitToSqlite = usePreInfoStore((s) => s.commitToSqlite);
  const loadStudentTracker = useClinicalStore((s) => s.loadStudentTracker);

  const handleStartTracking = async () => {
    const identifier =
      studentDraft?.fullName || activeUser?.identifier || 'Student';
    let targetStudentId =
      activeUser?.studentRecordId ||
      studentDraft?.studentId ||
      activeUser?.uid ||
      identifier;
    try {
      await initDatabase();
      if (studentDraft) {
        targetStudentId = await studentTrackerRepo.upsertStudentFromOnboarding({
          id: activeUser?.studentRecordId ?? undefined,
          externalId: studentDraft.studentId || activeUser?.uid || '1001',
          fullName: studentDraft.fullName,
          classSection: studentDraft.classSection || '8-B',
          schoolName:
            studentDraft.school || activeUser?.schoolName || 'Z.P. High School',
          guardianContact: studentDraft.guardianContact,
        });
      }
    } catch {
      // Non-fatal in preview environments without native SQLite
    }
    await commitToSqlite(targetStudentId);
    await loadStudentTracker(targetStudentId);
    if (!activeUser) {
      setAuthenticatedUser({
        uid: targetStudentId,
        identifier,
        role: 'student',
        status: 'active',
        schoolId: null,
      });
    }
    navigation.reset({
      index: 0,
      routes: [{ name: 'StudentTabs' }],
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <OfflineTopBar onBack={() => navigation.goBack()} />

        <View style={styles.centerContent}>
          <View style={styles.checkHalo}>
            <View style={styles.checkCircle}>
              <Check size={44} color={colors.textOnPrimary} strokeWidth={3} />
            </View>
          </View>

          <Text style={styles.title}>{t('preInfo.step4.title')}</Text>
          <Text style={styles.subtitle}>{t('preInfo.step4.subtitle')}</Text>
        </View>

        <PrimaryButton
          testID="p4-start-tracking-btn"
          label={t('preInfo.step4.startTracking')}
          onPress={() => void handleStartTracking()}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  checkHalo: {
    width: 118,
    height: 118,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 92,
    height: 92,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 290,
  },
});
