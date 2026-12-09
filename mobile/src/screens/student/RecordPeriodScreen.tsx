import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CalendarHeart, HeartHandshake, Sparkles } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../types/navigation';
import { colors, radii, spacing } from '../../theme/tokens';
import { BerryHeaderLayout } from '../../components/BerryHeaderLayout';
import { StepperCard } from '../../components/StepperCard';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';
import {
  type MenstrualFlow,
  useClinicalStore,
} from '../../store/useClinicalStore';
import {
  daysAgoIsoDate,
  getDoctorSuggestions,
  todayIsoDate,
} from '../../utils/cycleHelpers';

type Props = NativeStackScreenProps<RootStackParamList, 'RecordPeriod'>;

const FLOW_CARDS: Array<{
  value: MenstrualFlow;
  label: string;
  helper: string;
}> = [
  { value: 'Light', label: 'Light & easy', helper: 'Few pads needed' },
  { value: 'Normal', label: 'Normal & steady', helper: 'Usual 3–5 pads/day' },
  { value: 'Heavy', label: 'Very heavy', helper: 'Soaks quickly / frequent changes' },
];

const SCHOOL_DAYS = [
  { value: 0, label: 'None' },
  { value: 1, label: '1–2 days' },
  { value: 3, label: '3+ days' },
] as const;

export const RecordPeriodScreen: React.FC<Props> = ({ navigation }) => {
  const recordStudentPeriod = useClinicalStore((s) => s.recordStudentPeriod);
  const studentBaseline = useClinicalStore((s) => s.studentBaseline);

  const [startDate, setStartDate] = useState(todayIsoDate());
  const [durationDays, setDurationDays] = useState(
    studentBaseline?.period_duration_days ?? 5,
  );
  const [flow, setFlow] = useState<MenstrualFlow>(
    (studentBaseline?.flow as MenstrualFlow) || 'Normal',
  );
  const [padEvery2Hrs, setPadEvery2Hrs] = useState(false);
  const [largeClots, setLargeClots] = useState(false);
  const [suddenFlooding, setSuddenFlooding] = useState(false);
  const [missed90Days, setMissed90Days] = useState(false);
  const [missedSchoolDays, setMissedSchoolDays] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  const suggestion = useMemo(
    () =>
      getDoctorSuggestions({
        flow,
        durationDays,
        padEvery2Hrs,
        largeClots,
        suddenFlooding,
        missed90Days,
      }),
    [flow, durationDays, padEvery2Hrs, largeClots, suddenFlooding, missed90Days],
  );

  const handleSave = async (nextScreen: 'SymptomTracker' | 'back') => {
    setSaving(true);
    await recordStudentPeriod({
      startDate: startDate.trim() || todayIsoDate(),
      durationDays,
      flow,
      padEvery2Hrs,
      largeClots,
      suddenFlooding,
      missed90Days,
      missedSchoolDays,
    });
    setSaving(false);
    if (nextScreen === 'SymptomTracker') {
      navigation.replace('SymptomTracker');
    } else {
      navigation.goBack();
    }
  };

  const quickDates = [
    { label: 'Today', iso: todayIsoDate() },
    { label: 'Yesterday', iso: daysAgoIsoDate(1) },
    { label: '2 days ago', iso: daysAgoIsoDate(2) },
  ];

  return (
    <BerryHeaderLayout
      title="Record My Period"
      subtitle="Private & saved safely on your phone"
      onBack={() => navigation.goBack()}
      footer={
        <View style={styles.footerBtns}>
          <PrimaryButton
            testID="record-period-next-symptoms-btn"
            label={saving ? 'Saving...' : 'Save & Log How I Feel'}
            disabled={saving}
            onPress={() => void handleSave('SymptomTracker')}
          />
          <PrimaryButton
            testID="record-period-save-only-btn"
            label="Save Period Only"
            variant="outlined"
            disabled={saving}
            onPress={() => void handleSave('back')}
          />
        </View>
      }
    >
      <View style={styles.sectionCard}>
        <View style={styles.titleRow}>
          <CalendarHeart size={18} color={colors.primary} />
          <Text style={styles.sectionTitle}>When did your period start?</Text>
        </View>
        <View style={styles.pillRow}>
          {quickDates.map((qd) => {
            const active = startDate === qd.iso;
            return (
              <Pressable
                key={qd.label}
                testID={`period-date-${qd.label.toLowerCase().replace(/\s+/g, '-')}`}
                onPress={() => setStartDate(qd.iso)}
                style={[styles.choicePill, active && styles.choicePillActive]}
              >
                <Text
                  style={[
                    styles.choicePillText,
                    active && styles.choicePillTextActive,
                  ]}
                >
                  {qd.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <FormInput
          testID="period-start-date-input"
          label="Start date (YYYY-MM-DD)"
          value={startDate}
          onChangeText={setStartDate}
          placeholder="2026-12-09"
        />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          How many days did bleeding last (or usually lasts)?
        </Text>
        <StepperCard
          value={durationDays}
          unitLabel="days"
          min={1}
          max={15}
          onChange={setDurationDays}
          decrementTestID="period-duration-dec"
          incrementTestID="period-duration-inc"
          valueTestID="period-duration-val"
        />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>How did your menstrual flow feel?</Text>
        <View style={styles.flowList}>
          {FLOW_CARDS.map((card) => {
            const active = flow === card.value;
            return (
              <Pressable
                key={card.value}
                testID={`period-flow-${card.value.toLowerCase()}`}
                onPress={() => setFlow(card.value)}
                style={[styles.flowCard, active && styles.flowCardActive]}
              >
                <Text
                  style={[
                    styles.flowLabel,
                    active && styles.flowLabelActive,
                  ]}
                >
                  {card.label}
                </Text>
                <Text style={styles.flowHelper}>{card.helper}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>Quick heavy-bleeding check</Text>
        <YesNoQuestion
          testID="q-pad-2hrs"
          question="Did you need to change a fully soaked pad every 1–2 hours?"
          value={padEvery2Hrs}
          onChange={setPadEvery2Hrs}
        />
        <YesNoQuestion
          testID="q-large-clots"
          question="Did you see large blood clots (bigger than a coin)?"
          value={largeClots}
          onChange={setLargeClots}
        />
        <YesNoQuestion
          testID="q-sudden-flooding"
          question="Did you have sudden heavy gushes or flooding?"
          value={suddenFlooding}
          onChange={setSuddenFlooding}
        />
        <YesNoQuestion
          testID="q-missed-90"
          question="Have you missed your period for more than 90 days (3+ months)?"
          value={missed90Days}
          onChange={setMissed90Days}
        />
      </View>

      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>
          Did period pain or heavy flow make you miss school?
        </Text>
        <View style={styles.pillRow}>
          {SCHOOL_DAYS.map((opt) => {
            const active = missedSchoolDays === opt.value;
            return (
              <Pressable
                key={opt.label}
                onPress={() => setMissedSchoolDays(opt.value)}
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
      </View>

      <View
        testID="record-period-doctor-tip"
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
          {suggestion.tone === 'urgent' ? (
            <HeartHandshake size={18} color={colors.danger} />
          ) : (
            <Sparkles size={18} color={colors.primaryDark} />
          )}
          <Text style={styles.doctorTitle}>{suggestion.title}</Text>
        </View>
        <Text style={styles.doctorBody}>{suggestion.message}</Text>
      </View>
    </BerryHeaderLayout>
  );
};

interface YesNoProps {
  testID: string;
  question: string;
  value: boolean;
  onChange: (next: boolean) => void;
}

const YesNoQuestion: React.FC<YesNoProps> = ({
  testID,
  question,
  value,
  onChange,
}) => (
  <View style={styles.ynBlock}>
    <Text style={styles.ynQuestion}>{question}</Text>
    <View style={styles.ynRow}>
      <Pressable
        testID={`${testID}-yes`}
        onPress={() => onChange(true)}
        style={[styles.ynBtn, value && styles.ynBtnYesActive]}
      >
        <Text style={[styles.ynText, value && styles.ynTextActive]}>Yes</Text>
      </Pressable>
      <Pressable
        testID={`${testID}-no`}
        onPress={() => onChange(false)}
        style={[styles.ynBtn, !value && styles.ynBtnNoActive]}
      >
        <Text style={[styles.ynText, !value && styles.ynTextActive]}>No</Text>
      </Pressable>
    </View>
  </View>
);

const styles = StyleSheet.create({
  footerBtns: {
    gap: spacing.sm,
  },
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
  flowList: {
    gap: spacing.sm,
  },
  flowCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: spacing.md,
    gap: 2,
  },
  flowCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceTinted,
  },
  flowLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  flowLabelActive: {
    color: colors.primaryDark,
  },
  flowHelper: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  ynBlock: {
    gap: spacing.xs + 2,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceBlush,
  },
  ynQuestion: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  ynRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ynBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ynBtnYesActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  ynBtnNoActive: {
    backgroundColor: colors.surfaceTinted,
    borderColor: colors.borderStrong,
  },
  ynText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  ynTextActive: {
    color: colors.textPrimary,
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
