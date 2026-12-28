import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radii, spacing } from '../theme/tokens';
import { useResponsiveLayout } from '../theme/responsive';

interface StatTileProps {
  value: string | number;
  label: string;
  tone?: 'default' | 'low' | 'medium' | 'high' | 'berry';
  onPress?: () => void;
}

const TONE_MAP = {
  default: { bg: colors.surface, border: colors.border, val: colors.textPrimary },
  low: { bg: colors.successBg, border: '#B9E0C8', val: colors.success },
  medium: { bg: colors.warningBg, border: '#F2D79B', val: colors.warning },
  high: { bg: colors.dangerBg, border: '#F3C2BF', val: colors.danger },
  berry: {
    bg: colors.surfaceTinted,
    border: colors.borderStrong,
    val: colors.primaryDark,
  },
} as const;

export const StatTile: React.FC<StatTileProps> = React.memo(
  ({ value, label, tone = 'default', onPress }) => {
    const { isCompact } = useResponsiveLayout();
    const toneColors = TONE_MAP[tone];

    return (
      <Pressable
        disabled={!onPress}
        onPress={onPress}
        style={({ pressed }) => [
          styles.tile,
          {
            backgroundColor: toneColors.bg,
            borderColor: toneColors.border,
            paddingVertical: isCompact ? spacing.sm + 2 : spacing.md,
            paddingHorizontal: isCompact ? spacing.sm : spacing.md,
          },
          pressed && onPress && { opacity: 0.82 },
        ]}
      >
        <Text
          style={[
            styles.value,
            {
              color: toneColors.val,
              fontSize: isCompact ? 19 : 22,
            },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>
        <Text
          style={[styles.label, { fontSize: isCompact ? 11 : 12 }]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minWidth: 0,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: 2,
  },
  value: {
    fontWeight: '800',
  },
  label: {
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
