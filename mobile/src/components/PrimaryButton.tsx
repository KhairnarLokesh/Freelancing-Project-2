import React from 'react';
import { Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { colors, radii, spacing, touchTargets } from '../theme/tokens';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'filled' | 'outlined';
  disabled?: boolean;
  style?: ViewStyle;
  testID?: string;
}

/**
 * Accessible 50dp+ responsive CTA button in SakhiCare berry-maroon palette.
 */
export const PrimaryButton: React.FC<PrimaryButtonProps> = React.memo(
  ({
    label,
    onPress,
    variant = 'filled',
    disabled = false,
    style,
    testID,
  }) => {
    const isFilled = variant === 'filled';

    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.button,
          isFilled ? styles.filled : styles.outlined,
          disabled && styles.disabled,
          pressed && !disabled && styles.pressed,
          style,
        ]}
      >
        <Text
          style={[
            styles.label,
            isFilled ? styles.filledLabel : styles.outlinedLabel,
            disabled && styles.disabledLabel,
          ]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </Pressable>
    );
  },
);

const styles = StyleSheet.create({
  button: {
    minHeight: touchTargets.minHeight,
    borderRadius: radii.md + 2,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: {
    backgroundColor: colors.primary,
    shadowColor: colors.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 2,
  },
  outlined: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  disabled: {
    opacity: 0.48,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.15,
    textAlign: 'center',
  },
  filledLabel: {
    color: colors.textOnPrimary,
  },
  outlinedLabel: {
    color: colors.primaryDark,
  },
  disabledLabel: {
    opacity: 0.9,
  },
});
