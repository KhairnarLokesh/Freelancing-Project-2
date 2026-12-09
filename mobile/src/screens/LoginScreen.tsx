import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Eye, EyeOff, Info, WifiOff } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, UserRole } from '../types/navigation';
import { colors, radii, spacing, touchTargets } from '../theme/tokens';
import { OfflineTopBar } from '../components/OfflineTopBar';
import { PrimaryButton } from '../components/PrimaryButton';
import { authService } from '../services/authService';
import { syncService } from '../services/syncService';
import { menstrualRepo } from '../db/repositories/menstrualRepo';
import { useAppStore } from '../store/useAppStore';
import { useClinicalStore } from '../store/useClinicalStore';
import { usePreInfoStore } from '../store/usePreInfoStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

const ROUTE_MAP: Record<
  UserRole,
  'TeacherTabs' | 'HealthcareTabs' | 'StudentTabs' | 'AdminTabs'
> = {
  teacher: 'TeacherTabs',
  healthcare_worker: 'HealthcareTabs',
  student: 'StudentTabs',
  admin: 'AdminTabs',
};

export const LoginScreen: React.FC<Props> = ({ navigation, route }) => {
  const { t } = useTranslation();
  const selectedRole: UserRole = route.params?.role ?? 'teacher';
  const isStudentLogin = selectedRole === 'student';

  const isOffline = useAppStore((s) => s.isOffline);
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);
  const hydrateFromDb = useClinicalStore((s) => s.hydrateFromDb);
  const setActiveStudentId = useClinicalStore((s) => s.setActiveStudentId);
  const loadStudentTracker = useClinicalStore((s) => s.loadStudentTracker);
  const setStudentDraft = usePreInfoStore((s) => s.setStudentDraft);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotNotice, setShowForgotNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      setErrorMessage(t('login.validationEmpty'));
      return;
    }
    setErrorMessage(null);
    setSubmitting(true);

    const res = await authService.loginUser({
      identifier,
      password,
      isOffline,
      expectedRole: selectedRole,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    const { profile } = res;
    setAuthenticatedUser({
      uid: profile.uid,
      identifier: profile.username ?? profile.email,
      role: profile.role,
      status: profile.status,
      schoolId: profile.schoolId,
      schoolName: profile.schoolName ?? profile.organization ?? null,
      studentRecordId: profile.studentRecordId ?? null,
    });

    if (
      profile.status === 'pending' &&
      (profile.role === 'teacher' || profile.role === 'healthcare_worker')
    ) {
      navigation.reset({
        index: 0,
        routes: [
          {
            name: 'PendingApproval',
            params: {
              uid: profile.uid,
              email: profile.email,
              role: profile.role,
              offlineCreated: res.source === 'offline_cache',
            },
          },
        ],
      });
      return;
    }

    await hydrateFromDb();
    if (!isOffline) {
      void syncService.syncOutboxWithFirestore();
    }

    if (profile.role === 'student') {
      const allStudents = useClinicalStore.getState().students;
      const matchedStudent =
        (profile.studentRecordId
          ? allStudents.find((s) => s.id === profile.studentRecordId)
          : undefined) ??
        (profile.studentId
          ? allStudents.find((s) => s.externalId === profile.studentId)
          : undefined) ??
        allStudents.find(
          (s) => s.name.toLowerCase() === profile.fullName.toLowerCase(),
        );

      const resolvedStudentRecordId =
        matchedStudent?.id ?? profile.studentRecordId ?? profile.uid;

      setActiveStudentId(resolvedStudentRecordId);
      setStudentDraft({
        fullName: matchedStudent?.name ?? profile.fullName,
        studentId: matchedStudent?.externalId ?? profile.studentId ?? '',
        classSection: matchedStudent?.classSection ?? profile.classSection ?? '',
        school: matchedStudent?.school ?? profile.schoolName ?? '',
        guardianContact:
          matchedStudent?.guardianContact ?? profile.mobile ?? '',
      });

      const baseline = await menstrualRepo
        .getLatestBaselineForStudent(resolvedStudentRecordId)
        .catch(() => null);

      if (!baseline) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'StudentPreInfoDuration' }],
        });
        return;
      }

      await loadStudentTracker(resolvedStudentRecordId);
      navigation.reset({
        index: 0,
        routes: [{ name: 'StudentTabs' }],
      });
      return;
    }

    navigation.reset({
      index: 0,
      routes: [{ name: ROUTE_MAP[profile.role] }],
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <OfflineTopBar onBack={() => navigation.goBack()} />

          <View style={styles.header}>
            <View style={styles.roleChipRow}>
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>
                  {t(`login.roles.${selectedRole}`)}
                </Text>
              </View>
              <Pressable
                testID="login-change-role-btn"
                onPress={() => navigation.navigate('LoginRoleSelection')}
              >
                <Text style={styles.changeRoleLink}>{t('login.changeRole')}</Text>
              </Pressable>
            </View>
            <Text style={styles.title}>{t('login.title')}</Text>
            <Text style={styles.subtitle}>{t('login.subtitle')}</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                {isStudentLogin
                  ? t('login.studentEmailLabel')
                  : t('login.staffEmailLabel')}
              </Text>
              <TextInput
                testID="login-identifier-input"
                style={styles.input}
                value={identifier}
                onChangeText={(text) => {
                  setIdentifier(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder={
                  isStudentLogin
                    ? t('login.studentEmailPlaceholder')
                    : t('login.staffEmailPlaceholder')
                }
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType={isStudentLogin ? 'default' : 'email-address'}
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                {isStudentLogin
                  ? t('login.studentPinLabel')
                  : t('login.passwordLabel')}
              </Text>
              <View style={styles.passwordWrapper}>
                <TextInput
                  testID="login-password-input"
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={
                    isStudentLogin
                      ? t('login.studentPinPlaceholder')
                      : t('login.passwordPlaceholder')
                  }
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.eyeButton}
                >
                  {showPassword ? (
                    <EyeOff size={20} color={colors.textSecondary} />
                  ) : (
                    <Eye size={20} color={colors.textSecondary} />
                  )}
                </Pressable>
              </View>
            </View>

            <Pressable
              testID="login-forgot-btn"
              onPress={() => setShowForgotNotice((prev) => !prev)}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotText}>{t('login.forgotPassword')}</Text>
            </Pressable>

            {showForgotNotice ? (
              <View style={styles.noticeBox}>
                <Info size={16} color={colors.primaryDark} />
                <Text style={styles.noticeText}>
                  {t('login.forgotPasswordNotice')}
                </Text>
              </View>
            ) : null}

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <PrimaryButton
              testID="login-submit-btn"
              label={submitting ? t('common.loading') : t('login.loginButton')}
              disabled={submitting}
              onPress={() => void handleLogin()}
            />

            {selectedRole === 'teacher' || selectedRole === 'healthcare_worker' ? (
              <View style={styles.registerRow}>
                <Text style={styles.registerPrompt}>{t('login.newUserPrompt')} </Text>
                <Pressable
                  testID="login-register-link"
                  onPress={() => navigation.navigate('RoleSelection')}
                >
                  <Text style={styles.registerLink}>{t('login.registerLink')}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          <View style={styles.bottomSection}>
            <View style={styles.offlineBanner}>
              <WifiOff size={16} color={colors.primaryDark} />
              <Text style={styles.offlineBannerText}>{t('login.offlineNote')}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.xs,
  },
  roleChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  rolePill: {
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  rolePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  changeRoleLink: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
  },
  form: {
    gap: spacing.md + 2,
  },
  fieldGroup: {
    gap: spacing.xs + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textHeading,
  },
  input: {
    minHeight: touchTargets.minHeight,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.textPrimary,
  },
  passwordWrapper: {
    minHeight: touchTargets.minHeight,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
    minHeight: touchTargets.minHeight,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: colors.textPrimary,
  },
  eyeButton: {
    width: touchTargets.minIconSize,
    height: touchTargets.minIconSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textPrimary,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#F3C2BF',
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.danger,
    fontWeight: '600',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  registerPrompt: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  registerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  bottomSection: {
    marginTop: 'auto',
    gap: spacing.md,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md + 2,
  },
  offlineBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textSecondary,
  },
});
