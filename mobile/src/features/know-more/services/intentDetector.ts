import {
  ACKNOWLEDGEMENT_PATTERNS,
  GOODBYE_PATTERNS,
  GRATITUDE_PATTERNS,
  GREETING_RULES,
} from '../data/greetings';

export type MessageIntent =
  | 'GREETING'
  | 'GRATITUDE'
  | 'GOODBYE'
  | 'HEALTH_QUESTION'
  | 'NUTRITION_QUESTION'
  | 'MENSTRUAL_HEALTH'
  | 'ANEMIA_AWARENESS'
  | 'GENERAL_CONVERSATION'
  | 'UNKNOWN';

export interface IntentClassification {
  intent: MessageIntent;
  normalizedText: string;
  strippedQuery: string;
  matchedGreeting?: string;
}

const MENSTRUAL_KEYWORDS = [
  'period',
  'periods',
  'menstrual',
  'menstruation',
  'cramp',
  'cramps',
  'bleeding',
  'bleed',
  'flow',
  'pad',
  'pads',
  'cloth',
  'hygiene',
  'cycle',
  'clot',
  'clots',
  'flooding',
  'menarche',
  'irregular',
  'pms',
  'spotting',
  'sanitary',
  'uterus',
  'मासिक',
  'पीरियड',
  'पीरियड्स',
  'पाळी',
  'माहवारी',
  'स्वच्छता',
  'पैड',
  'पॅड',
  'ऐंठन',
  'पोटदुखी',
  'रक्तस्त्राव',
];

const NUTRITION_KEYWORDS = [
  'iron',
  'food',
  'foods',
  'eat',
  'eating',
  'nutrition',
  'diet',
  'spinach',
  'jaggery',
  'dates',
  'amla',
  'lemon',
  'vitamin',
  'tea',
  'coffee',
  'meal',
  'meals',
  'breakfast',
  'water',
  'hydration',
  'आयरन',
  'पोषण',
  'आहार',
  'खाना',
  'लोह',
  'पालक',
  'गुड़',
  'गूळ',
];

const ANEMIA_KEYWORDS = [
  'anemia',
  'anaemia',
  'hemoglobin',
  'haemoglobin',
  'hb',
  'tired',
  'tiredness',
  'fatigue',
  'weak',
  'weakness',
  'dizzy',
  'dizziness',
  'faint',
  'fainting',
  'pale',
  'pallor',
  'breathless',
  'shortness of breath',
  'exhausted',
  'एनीमिया',
  'ॲनिमिया',
  'थकान',
  'थकवा',
  'चक्कर',
  'कमजोरी',
  'हीमोग्लोबिन',
  'हिमोग्लोबिन',
];

const GENERAL_HEALTH_KEYWORDS = [
  'health',
  'healthy',
  'pain',
  'hurt',
  'hurts',
  'stomach',
  'belly',
  'backache',
  'headache',
  'symptom',
  'symptoms',
  'doctor',
  'clinic',
  'phc',
  'medicine',
  'tablet',
  'sleep',
  'exercise',
  'wellness',
  'body',
  'school',
  'दर्द',
  'स्वास्थ्य',
  'आरोग्य',
  'डॉक्टर',
  'लक्षण',
  'लक्षणे',
];

const ABOUT_ASSISTANT_PATTERNS = [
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
 * Normalizes punctuation and whitespace while preserving Unicode letters (English, Hindi, Marathi).
 */
export function normalizeMessageText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[!?,.;:'"()\[\]{}।…]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(normalizedText: string, phrase: string): boolean {
  const cleanPhrase = normalizeMessageText(phrase);
  if (!cleanPhrase) return false;
  const escaped = escapeRegExp(cleanPhrase);
  // Boundary-safe match across ASCII and Devanagari/Unicode
  const regex = new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, 'i');
  return regex.test(normalizedText);
}

function matchesAnyKeyword(normalizedText: string, keywords: string[]): boolean {
  return keywords.some((kw) => containsWholePhrase(normalizedText, kw));
}

function stripLeadingGreeting(normalizedText: string): string {
  const allPrefixes = [
    ...GREETING_RULES.flatMap((r) => r.patterns),
    'namaste',
    'namaskar',
  ].sort((a, b) => b.length - a.length);

  for (const prefix of allPrefixes) {
    const cleanPrefix = normalizeMessageText(prefix);
    if (normalizedText === cleanPrefix) return '';
    if (normalizedText.startsWith(`${cleanPrefix} `)) {
      return normalizedText.slice(cleanPrefix.length).trim();
    }
  }
  return normalizedText;
}

function findConversationalMatch(
  normalizedText: string,
  patterns: string[],
): string | undefined {
  const sorted = [...patterns].sort((a, b) => b.length - a.length);
  for (const p of sorted) {
    const cleanP = normalizeMessageText(p);
    if (normalizedText === cleanP) {
      return p;
    }
    // Allow short conversational extensions like "hello friend" or "thanks a lot"
    if (
      normalizedText.split(' ').length <= 4 &&
      containsWholePhrase(normalizedText, cleanP)
    ) {
      return p;
    }
  }
  return undefined;
}

/**
 * Classifies a student's message intent locally before any online RAG call.
 * Prevents greeting words inside longer health questions from hijacking the intent.
 */
export function detectIntent(rawText: string): IntentClassification {
  const normalizedText = normalizeMessageText(rawText);
  if (!normalizedText) {
    return { intent: 'UNKNOWN', normalizedText: '', strippedQuery: '' };
  }

  const strippedQuery = stripLeadingGreeting(normalizedText);
  const queryToInspect = strippedQuery || normalizedText;

  // 1. Check health-domain intents first so phrases like "Hi, why do periods hurt?"
  // are routed as health questions instead of pure greetings.
  const hasAnemia = matchesAnyKeyword(queryToInspect, ANEMIA_KEYWORDS);
  const hasNutrition = matchesAnyKeyword(queryToInspect, NUTRITION_KEYWORDS);
  const hasMenstrual = matchesAnyKeyword(queryToInspect, MENSTRUAL_KEYWORDS);
  const hasGeneralHealth = matchesAnyKeyword(
    queryToInspect,
    GENERAL_HEALTH_KEYWORDS,
  );

  if (hasAnemia) {
    return {
      intent: 'ANEMIA_AWARENESS',
      normalizedText,
      strippedQuery: queryToInspect,
    };
  }
  if (hasNutrition) {
    return {
      intent: 'NUTRITION_QUESTION',
      normalizedText,
      strippedQuery: queryToInspect,
    };
  }
  if (hasMenstrual) {
    return {
      intent: 'MENSTRUAL_HEALTH',
      normalizedText,
      strippedQuery: queryToInspect,
    };
  }
  if (hasGeneralHealth) {
    return {
      intent: 'HEALTH_QUESTION',
      normalizedText,
      strippedQuery: queryToInspect,
    };
  }

  // 2. Check gratitude, goodbye, and greetings on short conversational utterances.
  if (findConversationalMatch(normalizedText, GRATITUDE_PATTERNS)) {
    return { intent: 'GRATITUDE', normalizedText, strippedQuery };
  }

  if (findConversationalMatch(normalizedText, GOODBYE_PATTERNS)) {
    return { intent: 'GOODBYE', normalizedText, strippedQuery };
  }

  for (const rule of GREETING_RULES) {
    const matched = findConversationalMatch(normalizedText, rule.patterns);
    if (matched) {
      return {
        intent: 'GREETING',
        normalizedText,
        strippedQuery,
        matchedGreeting: rule.subIntent,
      };
    }
  }

  // 3. Acknowledgements & simple conversation ("ok", "got it", "who are you")
  if (findConversationalMatch(normalizedText, ACKNOWLEDGEMENT_PATTERNS)) {
    return {
      intent: 'GENERAL_CONVERSATION',
      normalizedText,
      strippedQuery,
    };
  }

  if (
    ABOUT_ASSISTANT_PATTERNS.some((p) => containsWholePhrase(normalizedText, p))
  ) {
    return {
      intent: 'GENERAL_CONVERSATION',
      normalizedText,
      strippedQuery,
    };
  }

  return {
    intent: 'UNKNOWN',
    normalizedText,
    strippedQuery: queryToInspect,
  };
}
