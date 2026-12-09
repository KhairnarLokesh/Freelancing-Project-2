import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  GraduationCap,
  Info,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, UserRole } from '../types/navigation';
import { colors, radii, spacing } from '../theme/tokens';
import { BerryHeaderLayout } from '../components/BerryHeaderLayout';
import { SelectionCard } from '../components/SelectionCard';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = NativeStackScreenProps<RootStackParamList, 'LoginRoleSelection'>;

const LOGIN_ROLE_OPTIONS: UserRole[] = [
  'student',
  'teacher',
  'healthcare_worker',
  'admin',
];

function renderLoginRoleIcon(role: UserRole) {
  switch (role) {
    case 'student':
      return <GraduationCap size={20} color={colors.primaryDark} />;
    case 'teacher':
      return <BookOpen size={20} color={colors.primaryDark} />;
    case 'healthcare_worker':
      return <Stethoscope size={20} color={colors.primaryDark} />;
    case 'admin':
      return <ShieldCheck size={20} color={colors.primaryDark} />;
  }
}

export const LoginRoleSelectionScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const [selectedRole, setSelectedRole] = useState<UserRole>('student');

  return (
    <BerryHeaderLayout
      title={t('loginRoleSelection.title')}
      subtitle={t('loginRoleSelection.subtitle')}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="login-role-continue-btn"
          label={t('loginRoleSelection.continue')}
          onPress={() => navigation.navigate('Login', { role: selectedRole })}
        />
      }
    >
      <View style={styles.rolesList}>
        {LOGIN_ROLE_OPTIONS.map((role) => (
          <SelectionCard
            key={role}
            testID={`login-role-option-${role}`}
            title={t(`loginRoleSelection.roles.${role}.title`)}
            subtitle={t(`loginRoleSelection.roles.${role}.description`)}
            selected={selectedRole === role}
            onPress={() => setSelectedRole(role)}
            leadingIcon={renderLoginRoleIcon(role)}
          />
        ))}
      </View>

      <View style={styles.hintBox}>
        <Info size={16} color={colors.primaryDark} />
        <Text style={styles.hintText}>{t('loginRoleSelection.studentNote')}</Text>
      </View>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  rolesList: {
    gap: spacing.md,
  },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md + 2,
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.primaryDark,
    fontWeight: '500',
  },
});
