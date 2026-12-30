import type { SupportedLanguage } from '../../../types/navigation';
import type { SQLiteAdapter } from '../../../db/types';
import { detectIntent, type MessageIntent } from './intentDetector';
import { handleGreeting } from './greetingHandler';
import { handleLocalConversation } from './conversationHandler';
import { searchOfflineKnowledge } from './offlineKnowledge';
import { queryOnlineRAG } from './onlineRAG';

export type ResponseMode =
  | 'local'
  | 'online_rag'
  | 'offline_faq'
  | 'offline_fallback';

export interface DispatchedKnowMoreResponse {
  text: string;
  intent: MessageIntent;
  mode: ResponseMode;
  sourceAttribution?: string;
  followUpQuestion?: string;
  isSafetyEscalation: boolean;
}

const URGENT_RED_FLAG_KEYWORDS = [
  'soaking pad',
  'every hour',
  'every 2 hours',
  'large clots',
  'fainting',
  'faint',
  'passed out',
  'missed 90 days',
  '3 months no period',
  'bleeding 10 days',
  'bleeding more than 7',
  'severe pain',
  'unbearable pain',
  'बेहोशी',
  'बहुत ज़्यादा ब्लीडिंग',
  'अतिरिक्त रक्तस्त्राव',
];

const SAFETY_ESCALATION_NOTE: Record<SupportedLanguage, string> = {
  en: '⚠️ Note: Because these symptoms sound concerning, please speak with a parent, teacher, or visit your nearest Primary Health Centre (PHC) / doctor promptly. Sakhi Care provides educational guidance only and cannot diagnose conditions.',
  hi: '⚠️ ध्यान दें: ये लक्षण गंभीर हो सकते हैं, इसलिए कृपया तुरंत अपने माता-पिता, शिक्षिका या नज़दीकी प्राथमिक स्वास्थ्य केंद्र (PHC) के डॉक्टर से बात करें। Sakhi Care केवल शैक्षिक जानकारी देता है, चिकित्सीय निदान नहीं।',
  mr: '⚠️ महत्त्वाचे: ही लक्षणे गंभीर असू शकतात, त्यामुळे कृपया लगेच पालक, शिक्षिका किंवा जवळच्या प्राथमिक आरोग्य केंद्रातील (PHC) डॉक्टरांशी संपर्क साधा. Sakhi Care केवळ शैक्षणिक माहिती देते, वैद्यकीय निदान करत नाही.',
};

function hasUrgentSafetySignal(normalizedText: string): boolean {
  return URGENT_RED_FLAG_KEYWORDS.some((kw) => normalizedText.includes(kw));
}

function isHealthIntent(intent: MessageIntent): boolean {
  return (
    intent === 'HEALTH_QUESTION' ||
    intent === 'NUTRITION_QUESTION' ||
    intent === 'MENSTRUAL_HEALTH' ||
    intent === 'ANEMIA_AWARENESS'
  );
}

/**
 * Central response dispatcher:
 * 1) Normalizes message & detects intent locally BEFORE any API call.
 * 2) Routes greetings, gratitude, goodbye & simple conversation locally.
 * 3) Routes health questions to Online RAG (when online) or Offline SQLite FAQs (when offline).
 * 4) Attaches non-diagnostic safety escalation note when red-flag symptoms appear.
 */
export async function dispatchKnowMoreMessage(params: {
  message: string;
  language: SupportedLanguage;
  isOffline: boolean;
  dbOverride?: SQLiteAdapter;
}): Promise<DispatchedKnowMoreResponse> {
  const { message, language, isOffline, dbOverride } = params;
  const classification = detectIntent(message);
  const { intent, normalizedText, strippedQuery, matchedGreeting } =
    classification;

  // 1. Local greeting handler (zero API calls)
  if (intent === 'GREETING') {
    const greeting = handleGreeting(message, language, matchedGreeting);
    return {
      text: greeting.text,
      intent,
      mode: 'local',
      isSafetyEscalation: false,
    };
  }

  // 2. Local conversation handler (gratitude, goodbye, acknowledgements — never queued)
  if (
    intent === 'GRATITUDE' ||
    intent === 'GOODBYE' ||
    intent === 'GENERAL_CONVERSATION'
  ) {
    const reply = handleLocalConversation({
      intent,
      rawText: message,
      language,
      isOffline,
    });
    return {
      text: reply,
      intent,
      mode: 'local',
      isSafetyEscalation: false,
    };
  }

  const urgentSignal = hasUrgentSafetySignal(normalizedText);

  // 3. Health-domain questions (or unknown utterances that might match local/RAG knowledge)
  if (isHealthIntent(intent)) {
    if (!isOffline) {
      const rag = await queryOnlineRAG({
        query: strippedQuery || message,
        language,
        dbOverride,
      });
      const isUrgent = rag.isSafetyEscalation || urgentSignal;
      const fullText =
        urgentSignal && !rag.isSafetyEscalation
          ? `${rag.answer}\n\n${SAFETY_ESCALATION_NOTE[language]}`
          : rag.answer;

      return {
        text: fullText,
        intent,
        mode: 'online_rag',
        sourceAttribution: rag.sourceAttribution,
        followUpQuestion: rag.followUpQuestion,
        isSafetyEscalation: isUrgent,
      };
    }

    // Offline health search against SQLite + approved FAQs
    const offline = await searchOfflineKnowledge({
      query: strippedQuery || message,
      language,
      dbOverride,
    });
    const isUrgent = offline.isSafetyEscalation || urgentSignal;
    const fullText =
      urgentSignal && !offline.isSafetyEscalation
        ? `${offline.answer}\n\n${SAFETY_ESCALATION_NOTE[language]}`
        : offline.answer;

    return {
      text: fullText,
      intent,
      mode: offline.matched ? 'offline_faq' : 'offline_fallback',
      sourceAttribution: offline.sourceAttribution,
      followUpQuestion: offline.followUpQuestion,
      isSafetyEscalation: isUrgent,
    };
  }

  // 4. UNKNOWN intent: check offline FAQ first when offline (or KB when online) before friendly fallback
  if (isOffline) {
    const offlineCheck = await searchOfflineKnowledge({
      query: strippedQuery || message,
      language,
      dbOverride,
    });
    if (offlineCheck.matched) {
      return {
        text: offlineCheck.answer,
        intent: 'HEALTH_QUESTION',
        mode: 'offline_faq',
        sourceAttribution: offlineCheck.sourceAttribution,
        followUpQuestion: offlineCheck.followUpQuestion,
        isSafetyEscalation: offlineCheck.isSafetyEscalation || urgentSignal,
      };
    }
    return {
      text: handleLocalConversation({
        intent: 'UNKNOWN',
        rawText: message,
        language,
        isOffline: true,
      }),
      intent: 'UNKNOWN',
      mode: 'offline_fallback',
      sourceAttribution: offlineCheck.sourceAttribution,
      isSafetyEscalation: urgentSignal,
    };
  }

  // Online UNKNOWN: friendly clarification without fabricating clinical answers
  return {
    text: handleLocalConversation({
      intent: 'UNKNOWN',
      rawText: message,
      language,
      isOffline: false,
    }),
    intent: 'UNKNOWN',
    mode: 'local',
    isSafetyEscalation: urgentSignal,
  };
}
