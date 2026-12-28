import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { colors, radii, spacing } from '../theme/tokens';
import { SakhiLogo } from '../components/SakhiLogo';
import { useAppStore } from '../store/useAppStore';
import { useClinicalStore } from '../store/useClinicalStore';
import i18n from '../i18n';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const SPLASH_DURATION_MS = 900;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const hydrateLanguage = useAppStore((s) => s.hydrateLanguage);
  const hydrateFromDb = useClinicalStore((s) => s.hydrateFromDb);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const hasNavigated = useRef(false);

  const proceedNext = () => {
    if (hasNavigated.current) return;
    hasNavigated.current = true;
    navigation.replace('LanguageSelection');
  };

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 450,
      useNativeDriver: true,
    }).start();

    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;

    const bootstrap = async () => {
      const savedLang = await hydrateLanguage();
      void hydrateFromDb();
      if (active && i18n.language !== savedLang) {
        await i18n.changeLanguage(savedLang);
      }
      if (active) {
        timer = setTimeout(proceedNext, SPLASH_DURATION_MS);
      }
    };

    void bootstrap();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <Pressable
        testID="splash-container"
        style={styles.container}
        onPress={proceedNext}
      >
        <View style={styles.topRow}>
          <View style={styles.offlinePill}>
            <WifiOff size={13} color={colors.textOnPrimary} />
            <Text style={styles.offlineText}>{t('common.offline')}</Text>
          </View>
        </View>

        <Animated.View style={[styles.centerBlock, { opacity: fadeAnim }]}>
          <SakhiLogo variant="full" size={168} />
          <Text style={styles.appName}>{t('common.appName')}</Text>
          <Text style={styles.tagline}>{t('common.tagline')}</Text>
        </Animated.View>

        <View style={styles.footer}>
          <View style={styles.loadingPill}>
            <ActivityIndicator size="small" color={colors.textOnPrimary} />
            <Text style={styles.loadingText}>{t('splash.loading')}</Text>
          </View>
          <Text style={styles.tapHint}>{t('splash.tapHint')}</Text>
        </View>
      </Pressable>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  offlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  offlineText: {
    color: colors.textOnPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  centerBlock: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
  },
  appName: {
    marginTop: spacing.xs,
    fontSize: 30,
    fontWeight: '800',
    color: colors.textOnPrimary,
    letterSpacing: -0.4,
  },
  tagline: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: colors.textOnPrimaryMuted,
    maxWidth: 280,
  },
  footer: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  loadingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.pill,
  },
  loadingText: {
    color: colors.textOnPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  tapHint: {
    color: colors.textOnPrimaryMuted,
    fontSize: 12,
    opacity: 0.85,
  },
});
