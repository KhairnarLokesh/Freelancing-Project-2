import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '../theme/tokens';
import { useResponsiveLayout } from '../theme/responsive';
import { OfflineTopBar } from './OfflineTopBar';

interface BerryHeaderLayoutProps {
  title: string;
  subtitle?: string;
  onBack: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/**
 * Shared responsive berry-header + scrollable blush body + sticky footer layout.
 */
export const BerryHeaderLayout: React.FC<BerryHeaderLayoutProps> = ({
  title,
  subtitle,
  onBack,
  children,
  footer,
}) => {
  const layout = useResponsiveLayout();
  const centeredStyle = layout.contentMaxWidth
    ? { maxWidth: layout.contentMaxWidth, width: '100%' as const, alignSelf: 'center' as const }
    : undefined;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View
        style={[
          styles.berryHeader,
          {
            paddingHorizontal: layout.horizontalPadding,
            paddingBottom: layout.headerPaddingBottom,
          },
        ]}
      >
        <View style={centeredStyle}>
          <OfflineTopBar variant="berry" onBack={onBack} />
          <Text
            style={[
              styles.headerTitle,
              { fontSize: layout.headerTitleSize },
            ]}
            numberOfLines={2}
            adjustsFontSizeToFit
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.headerSubtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <SafeAreaView
        style={[
          styles.bodySafeArea,
          { paddingHorizontal: layout.horizontalPadding },
        ]}
        edges={['bottom']}
      >
        <KeyboardAvoidingView
          style={[styles.flex, centeredStyle]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingTop: layout.isShort ? spacing.md : spacing.lg,
                gap: layout.isCompact ? spacing.sm + 2 : spacing.md,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={Platform.OS === 'android'}
          >
            {children}
          </ScrollView>

          {footer ? (
            <View
              style={[
                styles.footer,
                { paddingBottom: layout.isShort ? spacing.md : spacing.lg },
              ]}
            >
              {footer}
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.primary,
  },
  flex: {
    flex: 1,
  },
  berryHeader: {
    backgroundColor: colors.primary,
    paddingTop: spacing.xs + 2,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    gap: 2,
  },
  headerTitle: {
    fontWeight: '800',
    color: colors.textOnPrimary,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.textOnPrimaryMuted,
    marginTop: 1,
  },
  bodySafeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  footer: {
    paddingTop: spacing.sm + 2,
    gap: spacing.sm,
  },
});
