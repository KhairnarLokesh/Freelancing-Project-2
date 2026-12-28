import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Globe } from 'lucide-react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList, SupportedLanguage } from '../types/navigation';
import { colors, spacing } from '../theme/tokens';
import { OfflineTopBar } from '../components/OfflineTopBar';
import { SelectionCard } from '../components/SelectionCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { useAppStore } from '../store/useAppStore';
import i18n from '../i18n';

type Props = NativeStackScreenProps<RootStackParamList, 'LanguageSelection'>;

const LANGUAGE_CODES: SupportedLanguage[] = ['en', 'hi', 'mr'];

export const LanguageSelectionScreen: React.FC<Props> = ({ navigation }) => {
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const handleSelectLanguage = async (code: SupportedLanguage) => {
    await setLanguage(code);
    await i18n.changeLanguage(code);
  };

  const handleContinue = () => {
    navigation.navigate('Welcome');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <OfflineTopBar />

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>{t('language.title')}</Text>
            <Text style={styles.subtitle}>{t('language.subtitle')}</Text>
          </View>

          <View style={styles.optionsList}>
            {LANGUAGE_CODES.map((code) => (
              <SelectionCard
                key={code}
                testID={`language-option-${code}`}
                title={t(`language.options.${code}.title`)}
                subtitle={t(`language.options.${code}.subtitle`)}
                selected={language === code}
                onPress={() => void handleSelectLanguage(code)}
                leadingIcon={<Globe size={20} color={colors.primaryDark} />}
              />
            ))}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            testID="language-continue-btn"
            label={t('language.continue')}
            onPress={handleContinue}
          />
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: spacing.md,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.xs + 2,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  optionsList: {
    gap: spacing.md,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.md,
  },
  savedNote: {
    textAlign: 'center',
    fontSize: 13,
    color: colors.textSecondary,
  },
});
