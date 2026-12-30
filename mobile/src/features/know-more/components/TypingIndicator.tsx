import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { SakhiLogo } from '../../../components/SakhiLogo';
import { radii, spacing } from '../../../theme/tokens';
import { KNOW_MORE_THEME } from './ConnectionStatus';

export const TypingIndicator: React.FC = () => {
  const { t } = useTranslation();

  return (
    <View testID="know-more-typing-indicator" style={styles.row}>
      <View style={styles.avatar}>
        <SakhiLogo variant="mark" size={18} />
      </View>
      <View style={styles.bubble}>
        <ActivityIndicator size="small" color={KNOW_MORE_THEME.primary} />
        <Text style={styles.text}>{t('knowMore.typing')}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: '#FFF0F6',
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: KNOW_MORE_THEME.card,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: KNOW_MORE_THEME.secondaryText,
  },
});
