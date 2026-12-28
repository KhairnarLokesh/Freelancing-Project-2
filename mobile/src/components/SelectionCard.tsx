import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, radii, spacing } from '../theme/tokens';
import { useResponsiveLayout } from '../theme/responsive';

interface SelectionCardProps {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
  leadingIcon?: React.ReactNode;
  testID?: string;
}

/**
 * Responsive selectable radio option card.
 */
export const SelectionCard: React.FC<SelectionCardProps> = React.memo(
  ({ title, subtitle, selected, onPress, leadingIcon, testID }) => {
    const { isCompact } = useResponsiveLayout();

    return (
      <Pressable
        testID={testID}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          {
            paddingHorizontal: isCompact ? spacing.md : spacing.lg,
            paddingVertical: isCompact ? spacing.sm + 4 : spacing.md,
          },
          selected ? styles.cardSelected : styles.cardDefault,
          pressed && styles.cardPressed,
        ]}
      >
        {leadingIcon ? <View style={styles.iconBox}>{leadingIcon}</View> : null}

        <View style={styles.textColumn}>
          <Text
            style={[styles.title, selected && styles.titleSelected]}
            numberOfLines={1}
          >
            {title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {subtitle}
          </Text>
        </View>

        <View
          style={[
            styles.radioOuter,
            selected ? styles.radioOuterSelected : styles.radioOuterDefault,
          ]}
        >
          {selected ? (
            <Check size={13} color={colors.textOnPrimary} strokeWidth={3} />
          ) : null}
        </View>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  card: {
    minHeight: 64,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  cardDefault: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardSelected: {
    backgroundColor: colors.surfaceTinted,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  cardPressed: {
    opacity: 0.88,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceBadge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  titleSelected: {
    color: colors.primaryDark,
  },
  subtitle: {
    fontSize: 12.5,
    lineHeight: 17,
    color: colors.textSecondary,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterDefault: {
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  radioOuterSelected: {
    backgroundColor: colors.primary,
  },
});
