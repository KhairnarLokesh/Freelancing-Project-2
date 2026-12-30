import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Send } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing, touchTargets } from '../../../theme/tokens';
import { KNOW_MORE_THEME } from './ConnectionStatus';

interface ChatInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  value,
  onChangeText,
  onSend,
  disabled = false,
}) => {
  const { t } = useTranslation();
  const canSend = value.trim().length > 0 && !disabled;

  return (
    <View style={styles.container}>
      <TextInput
        testID="know-more-input"
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={t('knowMore.inputPlaceholder')}
        placeholderTextColor={KNOW_MORE_THEME.secondaryText}
        returnKeyType="send"
        multiline={false}
        editable={!disabled}
        onSubmitEditing={() => {
          if (canSend) onSend();
        }}
      />
      <Pressable
        testID="know-more-send-btn"
        accessibilityRole="button"
        accessibilityLabel={t('knowMore.sendLabel')}
        disabled={!canSend}
        onPress={onSend}
        style={({ pressed }) => [
          styles.sendBtn,
          !canSend && styles.sendBtnDisabled,
          pressed && canSend && { opacity: 0.85 },
        ]}
      >
        <Send size={18} color="#FFFFFF" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: touchTargets.minHeight,
    backgroundColor: KNOW_MORE_THEME.card,
    borderWidth: 1.5,
    borderColor: KNOW_MORE_THEME.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    fontSize: 15,
    color: KNOW_MORE_THEME.text,
  },
  sendBtn: {
    width: touchTargets.minHeight,
    height: touchTargets.minHeight,
    borderRadius: radii.pill,
    backgroundColor: KNOW_MORE_THEME.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
