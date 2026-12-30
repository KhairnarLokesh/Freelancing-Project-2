import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, BookOpen, Sparkles, WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { KnowMoreMessage } from '../../../db/seedData';
import { SakhiLogo } from '../../../components/SakhiLogo';
import { radii, spacing } from '../../../theme/tokens';
import { KNOW_MORE_THEME } from './ConnectionStatus';

interface ChatBubbleProps {
  message: KnowMoreMessage;
  onPressFollowUp?: (question: string) => void;
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hrs = date.getHours();
  const mins = String(date.getMinutes()).padStart(2, '0');
  const period = hrs >= 12 ? 'PM' : 'AM';
  const hr12 = hrs % 12 === 0 ? 12 : hrs % 12;
  return `${hr12}:${mins} ${period}`;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({
  message,
  onPressFollowUp,
}) => {
  const { t } = useTranslation();
  const isUser = message.sender === 'user';
  const timeLabel = formatMessageTime(message.createdAt);
  const isOfflineMode =
    message.mode === 'offline_faq' || message.mode === 'offline_fallback';

  if (isUser) {
    return (
      <View style={styles.userContainer}>
        <View style={styles.userBubble}>
          <Text style={styles.userText}>{message.text}</Text>
        </View>
        {timeLabel ? <Text style={styles.timeTextRight}>{timeLabel}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.assistantRow}>
      <View style={styles.avatarCircle}>
        <SakhiLogo variant="mark" size={20} />
      </View>

      <View style={styles.assistantContent}>
        <View
          style={[
            styles.assistantCard,
            message.isSafetyEscalation && styles.assistantCardUrgent,
          ]}
        >
          <View style={styles.assistantHeader}>
            <Sparkles size={13} color={KNOW_MORE_THEME.primary} />
            <Text style={styles.assistantName}>
              {t('knowMore.assistantName')}
            </Text>
            {isOfflineMode ? (
              <View style={styles.offlineBadge}>
                <WifiOff size={10} color={KNOW_MORE_THEME.primary} />
                <Text style={styles.offlineBadgeText}>
                  {t('knowMore.offlineBadge')}
                </Text>
              </View>
            ) : null}
          </View>

          {message.isSafetyEscalation ? (
            <View style={styles.safetyChip}>
              <AlertTriangle size={13} color="#B3251D" />
              <Text style={styles.safetyChipText}>
                {t('knowMore.safetyNote')}
              </Text>
            </View>
          ) : null}

          <Text style={styles.assistantText}>{message.text}</Text>

          {message.followUpQuestion ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => onPressFollowUp?.(message.followUpQuestion!)}
              style={({ pressed }) => [
                styles.followUpBox,
                pressed && { opacity: 0.8 },
              ]}
            >
              <Text style={styles.followUpText}>{message.followUpQuestion}</Text>
            </Pressable>
          ) : null}

          {message.sourceAttribution ? (
            <View style={styles.sourceRow}>
              <BookOpen size={12} color={KNOW_MORE_THEME.secondaryText} />
              <Text style={styles.sourceText}>
                {isOfflineMode
                  ? message.sourceAttribution
                  : `${t('knowMore.onlineSourcePrefix')}: ${message.sourceAttribution}`}
              </Text>
            </View>
          ) : null}
        </View>

        {timeLabel ? <Text style={styles.timeTextLeft}>{timeLabel}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  userContainer: {
    alignSelf: 'flex-end',
    maxWidth: '84%',
    gap: 4,
  },
  userBubble: {
    backgroundColor: KNOW_MORE_THEME.primary,
    borderRadius: radii.lg,
    borderBottomRightRadius: 4,
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.sm + 4,
  },
  userText: {
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  timeTextRight: {
    fontSize: 11,
    color: KNOW_MORE_THEME.secondaryText,
    alignSelf: 'flex-end',
  },
  assistantRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    maxWidth: '96%',
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: '#FFF0F6',
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  assistantContent: {
    flex: 1,
    gap: 4,
  },
  assistantCard: {
    backgroundColor: KNOW_MORE_THEME.card,
    borderRadius: radii.lg,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    padding: spacing.md + 2,
    gap: spacing.sm,
  },
  assistantCardUrgent: {
    borderColor: KNOW_MORE_THEME.urgentBorder,
    backgroundColor: KNOW_MORE_THEME.urgentBg,
  },
  assistantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  assistantName: {
    fontSize: 12,
    fontWeight: '800',
    color: KNOW_MORE_THEME.primary,
  },
  offlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: KNOW_MORE_THEME.softTint,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  offlineBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: KNOW_MORE_THEME.primary,
  },
  safetyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAE8E7',
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  safetyChipText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#B3251D',
  },
  assistantText: {
    fontSize: 15,
    lineHeight: 22,
    color: KNOW_MORE_THEME.text,
  },
  followUpBox: {
    backgroundColor: KNOW_MORE_THEME.softTint,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: KNOW_MORE_THEME.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 1,
  },
  followUpText: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '600',
    color: KNOW_MORE_THEME.primary,
  },
  sourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 2,
  },
  sourceText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    color: KNOW_MORE_THEME.secondaryText,
  },
  timeTextLeft: {
    fontSize: 11,
    color: KNOW_MORE_THEME.secondaryText,
    marginLeft: 2,
  },
});
