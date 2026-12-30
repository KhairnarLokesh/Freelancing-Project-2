import type { SupportedLanguage } from '../../../types/navigation';
import { GREETING_RULES, type GreetingSubIntent } from '../data/greetings';
import { normalizeMessageText } from './intentDetector';

export interface LocalGreetingResponse {
  text: string;
  subIntent: GreetingSubIntent;
}

function resolveGreetingSubIntent(
  normalizedText: string,
  hint?: string,
): GreetingSubIntent {
  if (hint) {
    const found = GREETING_RULES.find((r) => r.subIntent === hint);
    if (found) return found.subIntent;
  }

  for (const rule of GREETING_RULES) {
    for (const pattern of rule.patterns) {
      const cleanPattern = normalizeMessageText(pattern);
      if (
        normalizedText === cleanPattern ||
        normalizedText.startsWith(`${cleanPattern} `)
      ) {
        return rule.subIntent;
      }
    }
  }

  return 'hello';
}

/**
 * Local greeting detector & responder — runs strictly on-device with zero API calls.
 */
export function handleGreeting(
  rawText: string,
  language: SupportedLanguage,
  subIntentHint?: string,
): LocalGreetingResponse {
  const normalized = normalizeMessageText(rawText);
  const subIntent = resolveGreetingSubIntent(normalized, subIntentHint);
  const rule =
    GREETING_RULES.find((r) => r.subIntent === subIntent) ?? GREETING_RULES[4];

  return {
    text: rule.responses[language] ?? rule.responses.en,
    subIntent,
  };
}
