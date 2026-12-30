import type { SupportedLanguage } from '../../../types/navigation';
import {
  TRUSTED_HEALTH_KNOWLEDGE,
  type KnowledgeArticle,
} from '../data/healthKnowledge';
import { normalizeMessageText } from './intentDetector';
import { searchOfflineKnowledge } from './offlineKnowledge';
import type { SQLiteAdapter } from '../../../db/types';

export interface OnlineRagResult {
  answer: string;
  followUpQuestion?: string;
  sourceAttribution: string;
  isSafetyEscalation: boolean;
  retrievedFromRemote: boolean;
}

const REMOTE_RAG_TIMEOUT_MS = 8000;

const GENERAL_GUIDANCE_FALLBACK: Record<
  SupportedLanguage,
  { answer: string; followUp: string; source: string }
> = {
  en: {
    answer:
      'Taking care of your menstrual health starts with steady habits—eating iron-rich foods like leafy greens, lentils, jaggery, and dates paired with vitamin C (lemon or amla), staying hydrated, and changing pads every 4 to 6 hours. If you ever notice ongoing fatigue, dizziness, or very heavy bleeding, please check in with a healthcare worker or PHC doctor.',
    followUp:
      'Would you like to know more about period comfort, hygiene, or iron-rich foods?',
    source: 'Sakhi Care Trusted Health Guide (WHO / NHM)',
  },
  hi: {
    answer:
      'मासिक धर्म स्वास्थ्य की देखभाल नियमित अच्छी आदतों से होती है—हरी पत्तेदार सब्ज़ियाँ, दाल, गुड़ और खजूर को विटामिन C (नींबू या आंवला) के साथ खाएं, पर्याप्त पानी पिएं और हर 4 से 6 घंटे में पैड बदलें। यदि लगातार थकान, चक्कर या बहुत भारी ब्लीडिंग हो, तो स्वास्थ्य कार्यकर्ता या PHC डॉक्टर से मिलें।',
    followUp:
      'क्या आप पीरियड के दर्द से राहत, स्वच्छता या आयरन युक्त भोजन के बारे में अधिक जानना चाहेंगी?',
    source: 'Sakhi Care विश्वसनीय स्वास्थ्य मार्गदर्शिका (WHO / NHM)',
  },
  mr: {
    answer:
      'मासिक पाळीच्या आरोग्याची काळजी दैनंदिन सवयींपासून सुरू होते—पालक, डाळी, गूळ आणि खजूर यांसारखे लोहयुक्त पदार्थ व्हिटॅमिन C (लिंबू किंवा आवळा) सोबत घ्या, भरपूर पाणी प्या आणि दर 4 ते 6 तासांनी पॅड बदला. सतत थकवा, चक्कर किंवा खूप जास्त रक्तस्त्राव जाणवल्यास आरोग्य सेविका किंवा PHC डॉक्टरांचा सल्ला घ्या.',
    followUp:
      'तुम्हाला पाळीतील आराम, स्वच्छता किंवा लोहयुक्त आहाराबद्दल अधिक जाणून घ्यायला आवडेल का?',
    source: 'Sakhi Care विश्वासार्ह आरोग्य मार्गदर्शिका (WHO / NHM)',
  },
};

function scoreKnowledgeArticle(
  queryNormalized: string,
  article: KnowledgeArticle,
  language: SupportedLanguage,
): number {
  const tokens = queryNormalized.split(' ').filter((t) => t.length >= 2);
  let score = 0;

  for (const kw of article.keywords) {
    const cleanKw = normalizeMessageText(kw);
    if (!cleanKw) continue;
    if (queryNormalized === cleanKw) {
      score += 10;
    } else if (cleanKw.includes(' ') && queryNormalized.includes(cleanKw)) {
      score += 8;
    } else if (tokens.includes(cleanKw)) {
      score += 5;
    } else if (
      cleanKw.length >= 4 &&
      tokens.some((t) => t.startsWith(cleanKw) || cleanKw.startsWith(t))
    ) {
      score += 3;
    }
  }

  const titleTokens = normalizeMessageText(
    article.title[language] ?? article.title.en,
  ).split(' ');
  for (const t of tokens) {
    if (titleTokens.includes(t)) {
      score += 2;
    }
  }

  return score;
}

/**
 * Queries an optional external RAG endpoint if configured via `EXPO_PUBLIC_KNOW_MORE_RAG_URL`,
 * otherwise retrieves relevant context from Sakhi Care's curated WHO/NHM knowledge base.
 * Never fabricates citations, never diagnoses anemia, and handles retrieval failures gracefully.
 */
export async function queryOnlineRAG(params: {
  query: string;
  language: SupportedLanguage;
  dbOverride?: SQLiteAdapter;
}): Promise<OnlineRagResult> {
  const { query, language, dbOverride } = params;
  const ragUrl = process.env.EXPO_PUBLIC_KNOW_MORE_RAG_URL?.trim();

  // 1. Optional remote RAG service (strictly PII-free educational query)
  if (ragUrl) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REMOTE_RAG_TIMEOUT_MS);
    try {
      const response = await fetch(ragUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: query.trim(),
          language,
        }),
        signal: controller.signal,
      });

      if (response.ok) {
        const data = (await response.json()) as {
          answer?: unknown;
          source?: unknown;
          sources?: unknown;
          followUp?: unknown;
          isUrgent?: unknown;
        };

        const answerText =
          typeof data.answer === 'string' ? data.answer.trim() : '';
        if (answerText) {
          const verifiedSource =
            typeof data.source === 'string' && data.source.trim()
              ? data.source.trim()
              : Array.isArray(data.sources) && data.sources.length > 0
                ? data.sources.map(String).filter(Boolean).join(', ')
                : 'Sakhi Care Online Health Knowledge Base';

          return {
            answer: answerText,
            followUpQuestion:
              typeof data.followUp === 'string' && data.followUp.trim()
                ? data.followUp.trim()
                : undefined,
            sourceAttribution: verifiedSource,
            isSafetyEscalation: Boolean(data.isUrgent),
            retrievedFromRemote: true,
          };
        }
      }
    } catch {
      // Fall through gracefully to trusted local KB retrieval
    } finally {
      clearTimeout(timeoutId);
    }
  }

  // 2. Trusted Knowledge Base retrieval (curated WHO / MoHFW / NHM content)
  const normalized = normalizeMessageText(query);
  let bestScore = 0;
  let bestArticle: KnowledgeArticle | null = null;

  for (const article of TRUSTED_HEALTH_KNOWLEDGE) {
    const score = scoreKnowledgeArticle(normalized, article, language);
    if (score > bestScore) {
      bestScore = score;
      bestArticle = article;
    }
  }

  if (bestArticle && bestScore >= 4) {
    return {
      answer: bestArticle.content[language] ?? bestArticle.content.en,
      followUpQuestion:
        bestArticle.followUp[language] ?? bestArticle.followUp.en,
      sourceAttribution: bestArticle.sourceCitation,
      isSafetyEscalation: Boolean(bestArticle.isUrgent),
      retrievedFromRemote: false,
    };
  }

  // 3. Check local SQLite FAQ knowledge as secondary trusted context
  const localCheck = await searchOfflineKnowledge({
    query,
    language,
    dbOverride,
  });
  if (localCheck.matched) {
    return {
      answer: localCheck.answer,
      followUpQuestion: localCheck.followUpQuestion,
      sourceAttribution: localCheck.sourceAttribution,
      isSafetyEscalation: localCheck.isSafetyEscalation,
      retrievedFromRemote: false,
    };
  }

  const fallback =
    GENERAL_GUIDANCE_FALLBACK[language] ?? GENERAL_GUIDANCE_FALLBACK.en;
  return {
    answer: fallback.answer,
    followUpQuestion: fallback.followUp,
    sourceAttribution: fallback.source,
    isSafetyEscalation: false,
    retrievedFromRemote: false,
  };
}
