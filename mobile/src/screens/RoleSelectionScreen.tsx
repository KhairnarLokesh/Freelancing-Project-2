import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  Info,
  Stethoscope,
} from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RegisterableRole, RootStackParamList } from '../types/navigation';
import { colors, radii, spacing } from '../theme/tokens';
import { BerryHeaderLayout } from '../components/BerryHeaderLayout';
import { SelectionCard } from '../components/SelectionCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppStore } from '../store/useAppStore';

type Props = NativeStackScreenProps<RootStackParamList, 'RoleSelection'>;

const ROLE_OPTIONS: RegisterableRole[] = [
  'teacher',
  'healthcare_worker',
];

function renderRoleIcon(role: RegisterableRole) {
  switch (role) {
    case 'teacher':
      return <BookOpen size={20} color={colors.primaryDark} />;
    case 'healthcare_worker':
      return <Stethoscope size={20} color={colors.primaryDark} />;
  }
}

export const RoleSelectionScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const selectedRole = useAppStore((s) => s.selectedRegisterRole);
  const setSelectedRegisterRole = useAppStore((s) => s.setSelectedRegisterRole);

  const handleContinue = () => {
    switch (selectedRole) {
      case 'teacher':
        navigation.navigate('TeacherRegistration');
        break;
      case 'healthcare_worker':
        navigation.navigate('HealthcareRegistration');
        break;
    }
  };

  return (
    <BerryHeaderLayout
      title={t('roleSelection.title')}
      subtitle={t('roleSelection.subtitle')}
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="role-continue-btn"
          label={t('roleSelection.continue')}
          onPress={handleContinue}
        />
      }
    >
      <View style={styles.rolesList}>
        {ROLE_OPTIONS.map((role) => (
          <SelectionCard
            key={role}
            testID={`role-option-${role}`}
            title={t(`roleSelection.roles.${role}.title`)}
            subtitle={t(`roleSelection.roles.${role}.description`)}
            selected={selectedRole === role}
            onPress={() => setSelectedRegisterRole(role)}
            leadingIcon={renderRoleIcon(role)}
          />
        ))}
      </View>

      <View style={styles.adminNotice}>
        <Info size={16} color={colors.primaryDark} />
        <Text style={styles.adminNoticeText}>
          {t('roleSelection.studentTeacherNote')}
        </Text>
      </View>

      <View style={styles.adminNotice}>
        <Info size={16} color={colors.primaryDark} />
        <Text style={styles.adminNoticeText}>{t('roleSelection.adminNote')}</Text>
      </View>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  rolesList: {
    gap: spacing.md,
  },
  adminNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm + 2,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md + 2,
  },
  adminNoticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textSecondary,
  },
});
