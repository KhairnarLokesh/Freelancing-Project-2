import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppStore } from '../../store/useAppStore';
import { useClinicalStore } from '../../store/useClinicalStore';
import {
  generateDefaultStudentPin,
  toStudentUsername,
} from '../../utils/authIdentifiers';

type Props = NativeStackScreenProps<RootStackParamList, 'AddStudentInfo'>;

export const AddStudentInfoScreen: React.FC<Props> = ({ navigation }) => {
  const activeUser = useAppStore((s) => s.activeUser);
  const draft = useClinicalStore((s) => s.wizardDraft);
  const updateWizardDraft = useClinicalStore((s) => s.updateWizardDraft);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const inheritedSchool = activeUser?.schoolName || activeUser?.schoolId;
    if (!draft.school.trim() && inheritedSchool) {
      updateWizardDraft({ school: inheritedSchool });
    }
  }, [activeUser?.schoolName, activeUser?.schoolId, draft.school, updateWizardDraft]);

  const suggestedUsername = draft.name.trim()
    ? toStudentUsername(draft.name, draft.studentId || '1001')
    : '';
  const suggestedPin = generateDefaultStudentPin(
    draft.guardianContact,
    draft.studentId || '1001',
  );

  const handleNext = () => {
    if (!draft.name.trim()) {
      setError('Please enter the student name to continue.');
      return;
    }
    setError(null);
    navigation.navigate('AddStudentMenstrual');
  };

  return (
    <BerryHeaderLayout
      title="Add Student"
      subtitle="Step 1 of 4 • Student information"
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="add-student-info-next"
          label="Next: Menstrual health"
          onPress={handleNext}
        />
      }
    >
      <FormInput
        testID="wizard-student-name"
        label="Student name"
        value={draft.name}
        onChangeText={(name) => {
          setError(null);
          updateWizardDraft({ name });
        }}
        placeholder="Ananya Patil"
        autoCapitalize="words"
      />
      <FormInput
        label="Student ID (Auto-generated)"
        value={draft.studentId}
        onChangeText={(studentId) => updateWizardDraft({ studentId })}
        placeholder="Auto-generated"
      />
      <View style={styles.row}>
        <View style={styles.half}>
          <FormInput
            label="Age"
            value={draft.age}
            onChangeText={(age) => updateWizardDraft({ age })}
            placeholder="14"
            keyboardType="numeric"
          />
        </View>
        <View style={styles.quarter}>
          <FormInput
            label="Class"
            value={draft.className}
            onChangeText={(className) => updateWizardDraft({ className })}
            placeholder="8"
          />
        </View>
        <View style={styles.quarter}>
          <FormInput
            label="Section"
            value={draft.section}
            onChangeText={(section) => updateWizardDraft({ section })}
            placeholder="B"
            autoCapitalize="characters"
          />
        </View>
      </View>

      <FormInput
        label="School / College (inherited from Teacher)"
        value={draft.school}
        onChangeText={(school) => updateWizardDraft({ school })}
        placeholder="Z.P. High School"
      />
      <FormInput
        testID="wizard-student-guardian"
        label="Parent / guardian contact"
        value={draft.guardianContact}
        onChangeText={(guardianContact) =>
          updateWizardDraft({ guardianContact })
        }
        placeholder="+91 98xxxxxx45"
        keyboardType="phone-pad"
      />

      <View style={styles.credentialsBox}>
        <Text style={styles.credentialsTitle}>
          Student Login Credentials (for Student App Login)
        </Text>
        <FormInput
          testID="wizard-student-username"
          label="Student Username (easy to remember)"
          value={draft.studentUsername}
          onChangeText={(studentUsername) =>
            updateWizardDraft({ studentUsername })
          }
          placeholder={suggestedUsername || 'ananya1042'}
          autoCapitalize="none"
        />
        <FormInput
          testID="wizard-student-pin"
          label="6-Digit Student PIN"
          value={draft.studentPin}
          onChangeText={(studentPin) => updateWizardDraft({ studentPin })}
          placeholder={`Default: ${suggestedPin}`}
          keyboardType="numeric"
          autoCapitalize="none"
        />
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  half: {
    flex: 1.2,
  },
  quarter: {
    flex: 1,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  credentialsBox: {
    backgroundColor: colors.surfaceTinted,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.md,
    gap: spacing.sm,
  },
  credentialsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
