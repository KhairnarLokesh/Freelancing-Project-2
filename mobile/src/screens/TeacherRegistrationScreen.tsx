import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { colors, radii, spacing } from '../theme/tokens';
import { BerryHeaderLayout } from '../components/BerryHeaderLayout';
import { FormInput } from '../components/FormInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { authService } from '../services/authService';
import { useAppStore } from '../store/useAppStore';

type Props = NativeStackScreenProps<RootStackParamList, 'TeacherRegistration'>;

export const TeacherRegistrationScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const setAuthenticatedUser = useAppStore((s) => s.setAuthenticatedUser);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [school, setSchool] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const required = [fullName, email, mobile, teacherId, school, password];
    if (required.some((v) => !v.trim())) {
      setError(t('registration.validationRequired'));
      return;
    }
    setError(null);
    setSubmitting(true);
    const res = await authService.registerStaffUser({
      role: 'teacher',
      fullName,
      email,
      mobile,
      staffId: teacherId,
      schoolOrOrg: school,
      password,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setAuthenticatedUser({
      uid: res.profile.uid,
      identifier: res.profile.email,
      role: 'teacher',
      status: res.profile.status,
      schoolId: res.profile.schoolId,
      schoolName: res.profile.schoolName ?? school.trim(),
    });

    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'PendingApproval',
          params: {
            uid: res.profile.uid,
            email: res.profile.email,
            role: 'teacher',
            offlineCreated: res.source === 'offline_cache',
          },
        },
      ],
    });
  };

  return (
    <BerryHeaderLayout
      title={t('registration.teacher.title')}
      subtitle={t('registration.teacher.subtitle')}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="teacher-reg-submit-btn"
          label={submitting ? t('common.loading') : t('registration.teacher.submit')}
          disabled={submitting}
          onPress={() => void handleSubmit()}
        />
      }
    >
      <FormInput
        testID="teacher-full-name"
        label={t('registration.teacher.fullNameLabel')}
        value={fullName}
        onChangeText={setFullName}
        placeholder={t('registration.teacher.fullNamePlaceholder')}
        autoCapitalize="words"
      />
      <FormInput
        testID="teacher-email"
        label={t('registration.teacher.emailLabel')}
        value={email}
        onChangeText={setEmail}
        placeholder={t('registration.teacher.emailPlaceholder')}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <FormInput
        testID="teacher-mobile"
        label={t('registration.teacher.mobileLabel')}
        value={mobile}
        onChangeText={setMobile}
        placeholder={t('registration.teacher.mobilePlaceholder')}
        keyboardType="phone-pad"
        autoCapitalize="none"
      />
      <FormInput
        testID="teacher-id"
        label={t('registration.teacher.teacherIdLabel')}
        value={teacherId}
        onChangeText={setTeacherId}
        placeholder={t('registration.teacher.teacherIdPlaceholder')}
        autoCapitalize="characters"
      />
      <FormInput
        testID="teacher-school"
        label={t('registration.teacher.schoolLabel')}
        value={school}
        onChangeText={setSchool}
        placeholder={t('registration.teacher.schoolPlaceholder')}
        autoCapitalize="words"
      />
      <FormInput
        testID="teacher-password"
        label={t('registration.teacher.passwordLabel')}
        value={password}
        onChangeText={setPassword}
        placeholder={t('registration.teacher.passwordPlaceholder')}
        secureTextEntry
        autoCapitalize="none"
      />

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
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
});
