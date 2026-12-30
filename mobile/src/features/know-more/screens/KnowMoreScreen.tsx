import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ArrowDown, Sparkles, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { OfflineTopBar } from '../../../components/OfflineTopBar';
import { SakhiLogo } from '../../../components/SakhiLogo';
import { useAppStore } from '../../../store/useAppStore';
import { useClinicalStore } from '../../../store/useClinicalStore';
import { useResponsiveLayout } from '../../../theme/responsive';
import { colors, radii, spacing } from '../../../theme/tokens';
import { WELCOME_MESSAGES } from '../data/greetings';
import { ChatBubble } from '../components/ChatBubble';
import { ChatInput } from '../components/ChatInput';
import {
  ConnectionStatus,
  KNOW_MORE_THEME,
} from '../components/ConnectionStatus';
import { SuggestedQuestions } from '../components/SuggestedQuestions';
import { TypingIndicator } from '../components/TypingIndicator';

export const KnowMoreScreen: React.FC = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const layout = useResponsiveLayout();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const messagesListOffsetRef = useRef<number>(0);
  const pendingScrollUserMsgIdRef = useRef<string | null>(null);
  const lastSeenUserMsgIdRef = useRef<string | null>(null);

  const language = useAppStore((s) => s.language);
  const isOffline = useAppStore((s) => s.isOffline);
  const activeUid = useAppStore((s) => s.activeUser?.uid ?? 'guest');

  const messages = useClinicalStore((s) => s.knowMoreMessages);
  const knowMoreLoading = useClinicalStore((s) => s.knowMoreLoading);
  const loadKnowMoreHistory = useClinicalStore((s) => s.loadKnowMoreHistory);
  const sendKnowMoreMessage = useClinicalStore((s) => s.sendKnowMoreMessage);
  const clearKnowMoreHistory = useClinicalStore((s) => s.clearKnowMoreHistory);

  const [draft, setDraft] = useState('');
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const isProgrammaticScrollRef = useRef(false);

  useEffect(() => {
    void loadKnowMoreHistory(activeUid);
  }, [activeUid, loadKnowMoreHistory]);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (
      lastMsg &&
      lastMsg.sender === 'user' &&
      lastMsg.id !== lastSeenUserMsgIdRef.current
    ) {
      lastSeenUserMsgIdRef.current = lastMsg.id;
      pendingScrollUserMsgIdRef.current = lastMsg.id;
    }
  }, [messages]);

  const handleSend = (overrideText?: string) => {
    const target = (overrideText ?? draft).trim();
    if (!target || knowMoreLoading) return;
    if (!overrideText) setDraft('');
    void sendKnowMoreMessage(target);
  };

  const handleClearChat = () => {
    Alert.alert(
      t('knowMore.clearChatConfirmTitle'),
      t('knowMore.clearChatConfirmBody'),
      [
        { text: t('knowMore.cancel'), style: 'cancel' },
        {
          text: t('knowMore.confirmClear'),
          style: 'destructive',
          onPress: () => void clearKnowMoreHistory(activeUid),
        },
      ],
    );
  };

  const centeredStyle = layout.contentMaxWidth
    ? {
        maxWidth: layout.contentMaxWidth,
        width: '100%' as const,
        alignSelf: 'center' as const,
      }
    : undefined;

  const welcomeMessage = WELCOME_MESSAGES[language] ?? WELCOME_MESSAGES.en;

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
          <OfflineTopBar
            variant="berry"
            onBack={() => navigation.goBack()}
            rightAction={
              messages.length > 0 ? (
                <Pressable
                  testID="know-more-clear-btn"
                  accessibilityRole="button"
                  accessibilityLabel={t('knowMore.clearChat')}
                  onPress={handleClearChat}
                  style={({ pressed }) => [
                    styles.clearBtn,
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Trash2 size={15} color={colors.textOnPrimary} />
                </Pressable>
              ) : undefined
            }
          />
          <Text
            style={[styles.headerTitle, { fontSize: layout.headerTitleSize }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {t('knowMore.title')}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {t('knowMore.assistantName')} · {t('knowMore.assistantSubtitle')}
          </Text>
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
          <View style={styles.scrollWrapper}>
            <ScrollView
              testID="know-more-scroll-view"
              ref={scrollRef}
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
              scrollEventThrottle={16}
              onScrollBeginDrag={() => {
                isProgrammaticScrollRef.current = false;
              }}
              onScroll={(e) => {
                const { contentOffset, contentSize, layoutMeasurement } =
                  e.nativeEvent;
                const distanceFromBottom =
                  contentSize.height -
                  (contentOffset.y + layoutMeasurement.height);

                if (isProgrammaticScrollRef.current) {
                  if (distanceFromBottom <= 24) {
                    isProgrammaticScrollRef.current = false;
                    setShowScrollToBottom((prev) => (prev ? false : prev));
                  }
                  return;
                }

                const shouldShow = distanceFromBottom > 150;
                setShowScrollToBottom((prev) =>
                  prev === shouldShow ? prev : shouldShow,
                );
              }}
              onMomentumScrollEnd={(e) => {
                if (!isProgrammaticScrollRef.current) return;
                const { contentOffset, contentSize, layoutMeasurement } =
                  e.nativeEvent;
                const distanceFromBottom =
                  contentSize.height -
                  (contentOffset.y + layoutMeasurement.height);
                isProgrammaticScrollRef.current = false;
                if (distanceFromBottom <= 24) {
                  setShowScrollToBottom((prev) => (prev ? false : prev));
                }
              }}
            >
            <ConnectionStatus isOffline={isOffline} />

            {/* Friendly Welcome Message Card */}
            <View testID="know-more-welcome-card" style={styles.welcomeRow}>
              <View style={styles.welcomeAvatar}>
                <SakhiLogo variant="mark" size={22} />
              </View>
              <View style={styles.welcomeCard}>
                <View style={styles.welcomeHeader}>
                  <Sparkles size={14} color={KNOW_MORE_THEME.primary} />
                  <Text style={styles.welcomeTitle}>
                    {t('knowMore.assistantName')}
                  </Text>
                </View>
                <Text style={styles.welcomeText}>{welcomeMessage}</Text>
              </View>
            </View>

            {/* Conversation History */}
            {messages.length > 0 ? (
              <View
                style={styles.messagesList}
                onLayout={(e) => {
                  messagesListOffsetRef.current = e.nativeEvent.layout.y;
                }}
              >
                {messages.map((msg) => (
                  <View
                    key={msg.id}
                    testID={`know-more-msg-${msg.id}`}
                    onLayout={(e) => {
                      if (pendingScrollUserMsgIdRef.current === msg.id) {
                        const targetY = Math.max(
                          0,
                          messagesListOffsetRef.current +
                            e.nativeEvent.layout.y -
                            12,
                        );
                        pendingScrollUserMsgIdRef.current = null;
                        scrollRef.current?.scrollTo({
                          y: targetY,
                          animated: true,
                        });
                      }
                    }}
                  >
                    <ChatBubble
                      message={msg}
                      onPressFollowUp={(q) => handleSend(q)}
                    />
                  </View>
                ))}
              </View>
            ) : null}

            {knowMoreLoading ? <TypingIndicator /> : null}

            <SuggestedQuestions
              onSelectQuestion={(q) => handleSend(q)}
              disabled={knowMoreLoading}
            />

            <Text style={styles.safetyFooter}>{t('knowMore.safetyNote')}</Text>
            </ScrollView>

            {showScrollToBottom ? (
              <View style={styles.floatingBtnContainer} pointerEvents="box-none">
                <Pressable
                  testID="know-more-scroll-bottom-btn"
                  accessibilityRole="button"
                  accessibilityLabel="Scroll to bottom"
                  onPress={() => {
                    isProgrammaticScrollRef.current = true;
                    scrollRef.current?.scrollToEnd({ animated: true });
                  }}
                  style={({ pressed }) => [
                    styles.floatingScrollBtn,
                    pressed && { opacity: 0.85 },
                  ]}
                >
                  <ArrowDown size={24} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.footer,
              { paddingBottom: layout.isShort ? spacing.md : spacing.lg },
            ]}
          >
            <ChatInput
              value={draft}
              onChangeText={setDraft}
              onSend={() => handleSend()}
              disabled={knowMoreLoading}
            />
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: KNOW_MORE_THEME.primary,
  },
  flex: {
    flex: 1,
  },
  scrollWrapper: {
    flex: 1,
    position: 'relative',
  },
  floatingBtnContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    alignItems: 'center',
  },
  floatingScrollBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#AD286B',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  berryHeader: {
    backgroundColor: KNOW_MORE_THEME.primary,
    paddingTop: spacing.xs + 2,
    borderBottomLeftRadius: radii.xl,
    borderBottomRightRadius: radii.xl,
    gap: 2,
  },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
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
    backgroundColor: KNOW_MORE_THEME.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.md,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  welcomeAvatar: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: '#FFF0F6',
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  welcomeCard: {
    flex: 1,
    backgroundColor: KNOW_MORE_THEME.card,
    borderRadius: radii.lg,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    padding: spacing.md + 2,
    gap: spacing.xs + 2,
  },
  welcomeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  welcomeTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: KNOW_MORE_THEME.primary,
  },
  welcomeText: {
    fontSize: 15,
    lineHeight: 22,
    color: KNOW_MORE_THEME.text,
  },
  messagesList: {
    gap: spacing.md,
  },
  safetyFooter: {
    fontSize: 12,
    color: KNOW_MORE_THEME.secondaryText,
    textAlign: 'center',
    paddingVertical: spacing.xs,
  },
  footer: {
    paddingTop: spacing.sm + 2,
    gap: spacing.sm,
  },
});
