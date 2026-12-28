import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { colors, radii, spacing } from '../theme/tokens';
import { useResponsiveLayout } from '../theme/responsive';
import { OfflineTopBar } from '../components/OfflineTopBar';
import { SakhiLogo } from '../components/SakhiLogo';
import { PrimaryButton } from '../components/PrimaryButton';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

export const WelcomeScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const layout = useResponsiveLayout();
  const logoSize = layout.isShort ? 120 : layout.isCompact ? 136 : 160;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View
        style={[
          styles.container,
          { paddingHorizontal: layout.horizontalPadding },
        ]}
      >
        <OfflineTopBar
          onBack={() => navigation.navigate('LanguageSelection')}
          rightAction={
            <Pressable
              testID="welcome-language-btn"
              accessibilityRole="button"
              onPress={() => navigation.navigate('LanguageSelection')}
              style={({ pressed }) => [
                styles.langPill,
                pressed && { opacity: 0.75 },
              ]}
            >
              <Globe size={13} color={colors.primaryDark} />
              <Text style={styles.langPillText}>{t('welcome.changeLanguage')}</Text>
            </Pressable>
          }
        />

        <View style={styles.hero}>
          <SakhiLogo variant="full" size={logoSize} />
          <Text
            style={[
              styles.title,
              { fontSize: layout.isCompact ? 23 : 26 },
            ]}
          >
            {t('welcome.title')}
          </Text>
          <Text style={styles.description} numberOfLines={3}>
            {t('welcome.description')}
          </Text>
        </View>

        <View style={styles.actions}>
          <PrimaryButton
            testID="welcome-login-btn"
            label={t('welcome.login')}
            variant="filled"
            onPress={() => navigation.navigate('LoginRoleSelection')}
          />
          <PrimaryButton
            testID="welcome-register-btn"
            label={t('welcome.register')}
            variant="outlined"
            onPress={() => navigation.navigate('RoleSelection')}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    justifyContent: 'space-between',
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceTinted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md + 2,
    paddingHorizontal: spacing.sm,
  },
  title: {
    marginTop: spacing.sm,
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  actions: {
    gap: spacing.md,
    paddingTop: spacing.lg,
  },
});
