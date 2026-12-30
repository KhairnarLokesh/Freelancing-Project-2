import type { SupportedLanguage } from '../../../types/navigation';
import type { KnowMoreFaqRow, SQLiteAdapter } from '../../../db/types';
import { knowMoreRepo } from '../../../db/repositories/knowMoreRepo';
import { OFFLINE_FALLBACK_RESPONSES } from '../data/greetings';
import { OFFLINE_FAQ_SEEDS } from '../data/offlineFAQs';
import { normalizeMessageText } from './intentDetector';

export interface OfflineKnowledgeResult {
  matched: boolean;
  answer: string;
  followUpQuestion?: string;
  sourceAttribution: string;
  isSafetyEscalation: boolean;
}

const OFFLINE_SOURCE_LABEL: Record<SupportedLanguage, string> = {
  en: 'Offline · Saved health guide',
  hi: 'ऑफ़लाइन · सहेजी गई स्वास्थ्य मार्गदर्शिका',
  mr: 'ऑफलाइन · जतन केलेली आरोग्य मार्गदर्शिका',
};

const STOPWORDS = new Set([
  'why',
  'what',
  'when',
  'where',
  'how',
  'who',
  'is',
  'are',
  'am',
  'do',
  'does',
  'did',
  'can',
  'could',
  'should',
  'the',
  'a',
  'an',
  'in',
  'on',
  'at',
  'for',
  'to',
  'of',
  'and',
  'or',
  'my',
  'me',
  'i',
  'you',
  'with',
  'about',
]);

function tokenize(text: string): string[] {
  return normalizeMessageText(text)
    .split(' ')
    .filter((token) => token.length >= 2 && !STOPWORDS.has(token));
}

function scoreFaqCandidate(
  queryNormalized: string,
  queryTokens: string[],
  questionText: string,
  keywords: string[],
): number {
  let score = 0;

  for (const kw of keywords) {
    const cleanKw = normalizeMessageText(kw);
    if (!cleanKw) continue;
    if (queryNormalized === cleanKw) {
      score += 10;
    } else if (
      cleanKw.includes(' ') &&
      queryNormalized.includes(cleanKw)
    ) {
      score += 8;
    } else if (queryTokens.includes(cleanKw)) {
      score += 5;
    } else if (
      cleanKw.length >= 4 &&
      queryTokens.some((t) => t.startsWith(cleanKw) || cleanKw.startsWith(t))
    ) {
      score += 3;
    }
  }

  const qTokens = tokenize(questionText);
  for (const qt of qTokens) {
    if (queryTokens.includes(qt)) {
      score += 2;
    }
  }

  return score;
}

function parseKeywords(keywordsJson: string): string[] {
  try {
    const parsed = JSON.parse(keywordsJson);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

/**
 * Searches approved local FAQs stored in SQLite (`know_more_faqs`) with a
 * graceful fallback to bundled `OFFLINE_FAQ_SEEDS` if SQLite is unavailable.
 * Never claims to be a generative LLM and never makes cloud API calls.
 */
export async function searchOfflineKnowledge(params: {
  query: string;
  language: SupportedLanguage;
  dbOverride?: SQLiteAdapter;
}): Promise<OfflineKnowledgeResult> {
  const { query, language, dbOverride } = params;
  const queryNormalized = normalizeMessageText(query);
  const queryTokens = tokenize(query);

  if (!queryNormalized || queryTokens.length === 0) {
    return {
      matched: false,
      answer:
        OFFLINE_FALLBACK_RESPONSES[language] ?? OFFLINE_FALLBACK_RESPONSES.en,
      sourceAttribution: OFFLINE_SOURCE_LABEL[language],
      isSafetyEscalation: false,
    };
  }

  let candidates: Array<{
    question: string;
    answer: string;
    followUp: string | null;
    keywords: string[];
    sourceLabel: string;
    isUrgent: boolean;
  }> = [];

  try {
    const rows: KnowMoreFaqRow[] = await knowMoreRepo.getFaqsByLanguage(
      language,
      dbOverride,
    );
    candidates = rows.map((r) => ({
      question: r.question,
      answer: r.answer,
      followUp: r.follow_up,
      keywords: parseKeywords(r.keywords_json),
      sourceLabel: r.source_label,
      isUrgent: r.is_urgent === 1,
    }));
  } catch {
    candidates = OFFLINE_FAQ_SEEDS.map((seed) => ({
      question: seed.question[language] ?? seed.question.en,
      answer: seed.answer[language] ?? seed.answer.en,
      followUp: seed.followUp[language] ?? seed.followUp.en,
      keywords: seed.keywords,
      sourceLabel: seed.sourceLabel[language] ?? seed.sourceLabel.en,
      isUrgent: Boolean(seed.isUrgent),
    }));
  }

  let bestScore = 0;
  let bestCandidate: (typeof candidates)[number] | null = null;

  for (const item of candidates) {
    const score = scoreFaqCandidate(
      queryNormalized,
      queryTokens,
      item.question,
      item.keywords,
    );
    if (score > bestScore) {
      bestScore = score;
      bestCandidate = item;
    }
  }

  // Require a meaningful keyword/question overlap (>= 4) to avoid unrelated answers
  if (!bestCandidate || bestScore < 4) {
    return {
      matched: false,
      answer:
        OFFLINE_FALLBACK_RESPONSES[language] ?? OFFLINE_FALLBACK_RESPONSES.en,
      sourceAttribution: OFFLINE_SOURCE_LABEL[language],
      isSafetyEscalation: false,
    };
  }

  return {
    matched: true,
    answer: bestCandidate.answer,
    followUpQuestion: bestCandidate.followUp ?? undefined,
    sourceAttribution: `${OFFLINE_SOURCE_LABEL[language]} · ${bestCandidate.sourceLabel}`,
    isSafetyEscalation: bestCandidate.isUrgent,
  };
}
