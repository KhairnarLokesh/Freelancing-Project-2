import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Wifi, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '../../../theme/tokens';

export const KNOW_MORE_THEME = {
  primary: '#AD286B',
  background: '#FFF8FB',
  card: '#FFFFFF',
  text: '#38232E',
  secondaryText: '#806773',
  border: '#EBCDDC',
  softTint: '#FEF1F6',
  onlineText: '#2E7D4E',
  onlineBg: '#EAF6EF',
  offlineText: '#8A2946',
  offlineBg: '#FDECF2',
  urgentBorder: '#E29D98',
  urgentBg: '#FFF5F5',
} as const;

interface ConnectionStatusProps {
  isOffline: boolean;
}

/**
 * Displays live NetInfo-driven online/offline status without interrupting
 * an ongoing chat conversation.
 */
export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({
  isOffline,
}) => {
  const { t } = useTranslation();

  return (
    <View style={styles.wrapper}>
      <View
        testID="know-more-connection-status"
        style={[
          styles.pill,
          {
            backgroundColor: isOffline
              ? KNOW_MORE_THEME.offlineBg
              : KNOW_MORE_THEME.onlineBg,
            borderColor: isOffline ? KNOW_MORE_THEME.border : '#C5E4D1',
          },
        ]}
      >
        {isOffline ? (
          <WifiOff size={15} color={KNOW_MORE_THEME.offlineText} />
        ) : (
          <Wifi size={15} color={KNOW_MORE_THEME.onlineText} />
        )}
        <Text
          style={[
            styles.statusText,
            {
              color: isOffline
                ? KNOW_MORE_THEME.offlineText
                : KNOW_MORE_THEME.onlineText,
            },
          ]}
        >
          {isOffline ? t('knowMore.statusOffline') : t('knowMore.statusOnline')}
        </Text>
      </View>

      {isOffline ? (
        <View testID="know-more-offline-banner" style={styles.offlineBanner}>
          <Text style={styles.offlineBannerText}>
            {t('knowMore.offlineBanner')}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    gap: spacing.xs + 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 1,
  },
  statusText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  offlineBanner: {
    backgroundColor: KNOW_MORE_THEME.softTint,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  offlineBannerText: {
    fontSize: 12,
    lineHeight: 17,
    color: KNOW_MORE_THEME.secondaryText,
  },
});
