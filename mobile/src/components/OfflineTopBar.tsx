import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowLeft, Wifi, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { colors, radii, spacing, touchTargets } from '../theme/tokens';
import { SakhiLogo } from './SakhiLogo';
import { useAppStore } from '../store/useAppStore';

interface OfflineTopBarProps {
  variant?: 'light' | 'berry';
  onBack?: () => void;
  rightAction?: React.ReactNode;
  showBrand?: boolean;
}

/**
 * Consistent screen top bar showing back navigation / SakhiCare lotus logo
 * and the Offline indicator pill.
 */
export const OfflineTopBar: React.FC<OfflineTopBarProps> = ({
  variant = 'light',
  onBack,
  rightAction,
  showBrand = true,
}) => {
  const { t } = useTranslation();
  const isOffline = useAppStore((s) => s.isOffline);
  const isBerry = variant === 'berry';

  return (
    <View style={styles.container}>
      <View style={styles.leftSlot}>
        {onBack ? (
          <View style={styles.leftWithBrand}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.back')}
              onPress={onBack}
              style={({ pressed }) => [
                styles.backButton,
                {
                  backgroundColor: isBerry
                    ? 'rgba(255, 255, 255, 0.16)'
                    : colors.surfaceTinted,
                  borderColor: isBerry
                    ? 'rgba(255, 255, 255, 0.24)'
                    : colors.border,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <ArrowLeft
                size={20}
                color={isBerry ? colors.textOnPrimary : colors.textPrimary}
              />
            </Pressable>
            {showBrand ? (
              <View
                style={[
                  styles.brandMarkCircle,
                  isBerry && styles.brandMarkCircleBerry,
                ]}
              >
                <SakhiLogo variant="mark" size={22} />
              </View>
            ) : null}
          </View>
        ) : showBrand ? (
          <View style={styles.brandRow}>
            <View
              style={[
                styles.brandMarkCircle,
                isBerry && styles.brandMarkCircleBerry,
              ]}
            >
              <SakhiLogo variant="mark" size={24} />
            </View>
            <Text
              style={[
                styles.brandText,
                { color: isBerry ? colors.textOnPrimary : colors.primaryDark },
              ]}
              numberOfLines={1}
            >
              {t('common.appName')}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.rightSlot}>
        {rightAction}
        <View
          style={[
            styles.offlinePill,
            {
              backgroundColor: isBerry
                ? 'rgba(255, 255, 255, 0.18)'
                : colors.surfaceBadge,
              borderColor: isBerry
                ? 'rgba(255, 255, 255, 0.28)'
                : colors.border,
            },
          ]}
        >
          {isOffline ? (
            <WifiOff
              size={13}
              color={isBerry ? colors.textOnPrimary : colors.primaryDark}
            />
          ) : (
            <Wifi
              size={13}
              color={isBerry ? colors.textOnPrimary : colors.success}
            />
          )}
          <Text
            style={[
              styles.offlineText,
              {
                color: isBerry
                  ? colors.textOnPrimary
                  : isOffline
                    ? colors.primaryDark
                    : colors.success,
              },
            ]}
            numberOfLines={1}
          >
            {isOffline ? t('common.offline') : t('common.online')}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: touchTargets.minIconSize,
    marginBottom: spacing.sm,
  },
  leftSlot: {
    flexShrink: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  leftWithBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandMarkCircle: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: '#FFF0F6',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkCircleBerry: {
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  brandText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: spacing.xs + 2,
    marginLeft: spacing.sm,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  offlineText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
