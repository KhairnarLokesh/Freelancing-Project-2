import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '../../../theme/tokens';
import { KNOW_MORE_THEME } from './ConnectionStatus';

interface SuggestedQuestionsProps {
  onSelectQuestion: (question: string) => void;
  disabled?: boolean;
}

export const SuggestedQuestions: React.FC<SuggestedQuestionsProps> = ({
  onSelectQuestion,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const rawQuestions = t('knowMore.suggestedQuestions', {
    returnObjects: true,
  });

  const questions = Array.isArray(rawQuestions)
    ? rawQuestions.map(String)
    : [
        'Why do periods hurt?',
        'How can I maintain menstrual hygiene?',
        'What foods are rich in iron?',
        'What are the signs of anemia?',
        'How can I manage period cramps?',
        'Why do I feel tired during periods?',
      ];

  return (
    <View style={styles.section}>
      <Text style={styles.label}>{t('knowMore.tryAsking')}</Text>
      <View style={styles.chipsWrap}>
        {questions.map((topic, idx) => (
          <Pressable
            key={`${idx}-${topic}`}
            testID={`know-more-topic-${idx}`}
            accessibilityRole="button"
            disabled={disabled}
            onPress={() => onSelectQuestion(topic)}
            style={({ pressed }) => [
              styles.chip,
              pressed && { opacity: 0.78 },
              disabled && { opacity: 0.5 },
            ]}
          >
            <Text style={styles.chipText}>{topic}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  section: {
    gap: spacing.sm,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: KNOW_MORE_THEME.secondaryText,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: KNOW_MORE_THEME.softTint,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: 10,
    minHeight: 42,
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 13,
    fontWeight: '700',
    color: KNOW_MORE_THEME.primary,
  },
});
