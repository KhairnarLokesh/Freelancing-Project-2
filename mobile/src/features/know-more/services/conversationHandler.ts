import type { SupportedLanguage } from '../../../types/navigation';
import {
  ABOUT_ASSISTANT_RESPONSES,
  ACKNOWLEDGEMENT_RESPONSES,
  GOODBYE_RESPONSES,
  GRATITUDE_RESPONSES,
  OFFLINE_FALLBACK_RESPONSES,
  UNKNOWN_ONLINE_RESPONSES,
} from '../data/greetings';
import { normalizeMessageText, type MessageIntent } from './intentDetector';

const ABOUT_TRIGGERS = [
  'who are you',
  'what can you do',
  'what are you',
  'help me',
  'how can you help',
  'तुम कौन हो',
  'आप कौन हैं',
  'तुम्ही कोण आहात',
];

/**
 * Handles local non-RAG conversational intents (gratitude, goodbye, acknowledgements,
 * assistant introduction, and friendly unknown fallbacks) without network calls.
 */
export function handleLocalConversation(params: {
  intent: MessageIntent;
  rawText: string;
  language: SupportedLanguage;
  isOffline: boolean;
}): string {
  const { intent, rawText, language, isOffline } = params;
  const normalized = normalizeMessageText(rawText);

  switch (intent) {
    case 'GRATITUDE':
      return GRATITUDE_RESPONSES[language] ?? GRATITUDE_RESPONSES.en;

    case 'GOODBYE':
      return GOODBYE_RESPONSES[language] ?? GOODBYE_RESPONSES.en;

    case 'GENERAL_CONVERSATION': {
      const asksAbout = ABOUT_TRIGGERS.some((trigger) =>
        normalized.includes(normalizeMessageText(trigger)),
      );
      if (asksAbout) {
        return ABOUT_ASSISTANT_RESPONSES[language] ?? ABOUT_ASSISTANT_RESPONSES.en;
      }
      return ACKNOWLEDGEMENT_RESPONSES[language] ?? ACKNOWLEDGEMENT_RESPONSES.en;
    }

    case 'UNKNOWN':
    default:
      if (isOffline) {
        return OFFLINE_FALLBACK_RESPONSES[language] ?? OFFLINE_FALLBACK_RESPONSES.en;
      }
      return UNKNOWN_ONLINE_RESPONSES[language] ?? UNKNOWN_ONLINE_RESPONSES.en;
  }
}
