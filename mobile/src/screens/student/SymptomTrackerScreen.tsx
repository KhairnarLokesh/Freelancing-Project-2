import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { HeartPulse, Sparkles } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  type IronIntake,
  useClinicalStore,
} from '../../store/useClinicalStore';
import { getDoctorSuggestions } from '../../utils/cycleHelpers';

type Props = NativeStackScreenProps<RootStackParamList, 'SymptomTracker'>;

const BODY_SIGNAL_OPTIONS: Array<{
  key: string;
  label: string;
  hint: string;
}> = [
  { key: 'Fatigue', label: 'Very tired / low energy', hint: 'Tired even after sleep' },
  { key: 'Dizziness', label: 'Dizzy / head spinning', hint: 'Especially standing up' },
  { key: 'Weakness', label: 'Body weakness', hint: 'Hard to walk or focus' },
  { key: 'Breathlessness', label: 'Short of breath on stairs', hint: 'Fast heartbeat' },
  { key: 'Pale skin', label: 'Pale palms or inner eyelids', hint: 'Looks lighter than usual' },
  { key: 'Cramps', label: 'Tummy cramps', hint: 'Lower belly ache' },
  { key: 'Back pain', label: 'Lower back ache', hint: 'During or before period' },
  { key: 'Headache', label: 'Headache', hint: 'Throbbing or dull pain' },
];

const CRAMP_LEVELS = ['None', 'Mild', 'Moderate', 'Severe'] as const;
const IRON_FOOD_CHOICES: Array<{ value: IronIntake; label: string }> = [
  { value: 'Daily', label: 'Yes, daily' },
  { value: 'Weekly', label: 'Sometimes (weekly)' },
  { value: 'Rarely', label: 'Rarely' },
];

export const SymptomTrackerScreen: React.FC<Props> = ({ navigation }) => {
  const logStudentSymptomsAndAssess = useClinicalStore(
    (s) => s.logStudentSymptomsAndAssess,
  );
  const studentPeriodLogs = useClinicalStore((s) => s.studentPeriodLogs);
  const latestPeriod = studentPeriodLogs[0];

  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [crampsSeverity, setCrampsSeverity] =
    useState<(typeof CRAMP_LEVELS)[number]>('None');
  const [ironIntake, setIronIntake] = useState<IronIntake>('Weekly');
  const [teaAfterMeals, setTeaAfterMeals] = useState(false);
  const [hemoglobinText, setHemoglobinText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleSymptom = (key: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  const parsedHb = useMemo(() => {
    const trimmed = hemoglobinText.trim();
    if (!trimmed) return null;
    const val = Number(trimmed);
    return Number.isFinite(val) ? val : NaN;
  }, [hemoglobinText]);

  const suggestion = useMemo(
    () =>
      getDoctorSuggestions({
        flow: latestPeriod?.flow,
        durationDays: latestPeriod?.duration_days,
        padEvery2Hrs: Boolean(latestPeriod?.pad_every_2hrs),
        largeClots: Boolean(latestPeriod?.large_clots),
        suddenFlooding: Boolean(latestPeriod?.sudden_flooding),
        missed90Days: Boolean(latestPeriod?.missed_90_days),
        symptoms: selectedSymptoms,
        ironIntake,
        teaAfterMeals,
        hemoglobin: parsedHb !== null && !Number.isNaN(parsedHb) ? parsedHb : null,
      }),
    [latestPeriod, selectedSymptoms, ironIntake, teaAfterMeals, parsedHb],
  );

  const handleSaveAndAssess = async () => {
    if (parsedHb !== null && (Number.isNaN(parsedHb) || parsedHb < 2 || parsedHb > 22)) {
      setError('Please enter a valid Hb value between 2.0 and 22.0 g/dL, or leave it blank.');
      return;
    }
    setError(null);
    setSaving(true);
    await logStudentSymptomsAndAssess({
      symptoms: selectedSymptoms,
      crampsSeverity,
      ironIntake,
      teaAfterMeals,
      hemoglobin: parsedHb,
    });
    setSaving(false);
    navigation.replace('MyRiskAssessment');
  };

  return (
    <BerryHeaderLayout
      title="How are you feeling?"
      subtitle="Tap what matches today — helps spot low iron early"
      onBack={() => navigation.goBack()}
      footer={
        <PrimaryButton
          testID="symptom-save-assess-btn"
          label={saving ? 'Saving...' : 'Save & Check My Wellness'}
          disabled={saving}
          onPress={() => void handleSaveAndAssess()}
        />
      }
    >
      <View style={styles.sectionCard}>
        <View style={styles.titleRow}>
          <HeartPulse size={18} color={colors.primary} />
          <Text style={styles.sectionTitle}>
            Any body signals or period discomfort?
          </Text>
        </View>
        <Text style={styles.helperText}>
          Select all that you feel, or leave unselected if you feel fine.
        </Text>
        <View style={styles.chipsGrid}>
          {BODY_SIGNAL_OPTIONS.map((opt) => {
            const active = selectedSymptoms.includes(opt.key);
            return (
              <Pressable
                key={opt.key}
                testID={`symptom-chip-${opt.key.toLowerCase().replace(/\s+/g, '-')}`}
                onPress={() => toggleSymptom(opt.key)}
                style={[styles.symptomCard, active && styles.symptomCardActive]}
              >
                <Text
                  style={[
                    styles.symptomLabel,
                    active && styles.symptomLabelActive,
                  ]}
                >
                  {opt.label}
                </Text>
                <Text style={styles.symptomHint}>{opt.hint}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>How painful are your period cramps?</Text>
        <View style={styles.pillRow}>
          {CRAMP_LEVELS.map((lvl) => {
            const active = crampsSeverity === lvl;
            return (
              <Pressable
                key={lvl}
                onPress={() => setCrampsSeverity(lvl)}
                style={[styles.choicePill, active && styles.choicePillActive]}
              >
                <Text
                  style={[
                    styles.choicePillText,
                    active && styles.choicePillTextActive,
                  ]}
                >
                  {lvl}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          How often do you eat iron-rich foods (palak, chana, dal, ragi, jaggery, dates)?
        </Text>
        <View style={styles.pillRow}>
          {IRON_FOOD_CHOICES.map((opt) => {
            const active = ironIntake === opt.value;
            return (
              <Pressable
                key={opt.value}
                testID={`symptom-iron-${opt.value.toLowerCase()}`}
                onPress={() => setIronIntake(opt.value)}
                style={[styles.choicePill, active && styles.choicePillActive]}
              >
                <Text
                  style={[
                    styles.choicePillText,
                    active && styles.choicePillTextActive,
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          testID="symptom-tea-toggle"
          onPress={() => setTeaAfterMeals((v) => !v)}
          style={[styles.toggleRow, teaAfterMeals && styles.toggleRowActive]}
        >
          <Text style={styles.toggleLabel}>
            Do you drink tea or coffee right after meals?
          </Text>
          <Text style={styles.toggleValue}>{teaAfterMeals ? 'Yes' : 'No'}</Text>
        </Pressable>

        <FormInput
          testID="symptom-hb-input"
          label="Hemoglobin (Hb in g/dL) — Optional"
          value={hemoglobinText}
          onChangeText={(txt) => {
            setHemoglobinText(txt);
            if (error) setError(null);
          }}
          placeholder="Leave blank if not tested"
          keyboardType="decimal-pad"
        />
        <Text style={styles.helperText}>
          Never guessed—leave empty if no recent blood test.
        </Text>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>

      <View
        testID="symptom-doctor-tip"
        style={[
          styles.doctorCard,
          suggestion.tone === 'urgent'
            ? styles.doctorUrgent
            : suggestion.tone === 'attention'
              ? styles.doctorAttention
              : styles.doctorInfo,
        ]}
      >
        <View style={styles.titleRow}>
          <Sparkles
            size={18}
            color={suggestion.tone === 'urgent' ? colors.danger : colors.primaryDark}
          />
          <Text style={styles.doctorTitle}>{suggestion.title}</Text>
        </View>
        <Text style={styles.doctorBody}>{suggestion.message}</Text>
      </View>
    </BerryHeaderLayout>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  helperText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  chipsGrid: {
    gap: spacing.sm,
  },
  symptomCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.md,
    gap: 2,
  },
  symptomCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTinted,
  },
  symptomLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  symptomLabelActive: {
    color: colors.primaryDark,
  },
  symptomHint: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  choicePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  choicePillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  choicePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  choicePillTextActive: {
    color: colors.textOnPrimary,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  toggleRowActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTinted,
  },
  toggleLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  toggleValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  doctorCard: {
    borderRadius: radii.xl,
    borderWidth: 1.5,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  doctorInfo: {
    backgroundColor: colors.surfaceTinted,
    borderColor: colors.borderStrong,
  },
  doctorAttention: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warning,
  },
  doctorUrgent: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
  },
  doctorTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  doctorBody: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.textPrimary,
  },
});
