import { closeDatabase, initDatabase } from '../src/db/database';
import { knowMoreRepo } from '../src/db/repositories/knowMoreRepo';
import {
  OFFLINE_FALLBACK_RESPONSES,
  GRATITUDE_RESPONSES,
  GOODBYE_RESPONSES,
} from '../src/features/know-more/data/greetings';
import { detectIntent } from '../src/features/know-more/services/intentDetector';
import { handleGreeting } from '../src/features/know-more/services/greetingHandler';
import { handleLocalConversation } from '../src/features/know-more/services/conversationHandler';
import { searchOfflineKnowledge } from '../src/features/know-more/services/offlineKnowledge';
import { queryOnlineRAG } from '../src/features/know-more/services/onlineRAG';
import { dispatchKnowMoreMessage } from '../src/features/know-more/services/responseDispatcher';

describe('Know More Services — Unit Tests', () => {
  beforeEach(async () => {
    await closeDatabase();
    await initDatabase();
  });

  afterEach(async () => {
    delete process.env.EXPO_PUBLIC_KNOW_MORE_RAG_URL;
    jest.restoreAllMocks();
    await closeDatabase();
  });

  describe('Intent detection & Greeting false-match prevention', () => {
    it('classifies greetings, gratitude, goodbye, and acknowledgements accurately', () => {
      expect(detectIntent('Hello!').intent).toBe('GREETING');
      expect(detectIntent('  HI!! ').intent).toBe('GREETING');
      expect(detectIntent('Good morning.').intent).toBe('GREETING');
      expect(detectIntent('good evening').intent).toBe('GREETING');
      expect(detectIntent('How are you?').intent).toBe('GREETING');
      expect(detectIntent('Thanks a lot!').intent).toBe('GRATITUDE');
      expect(detectIntent('Thank you').intent).toBe('GRATITUDE');
      expect(detectIntent('Goodbye!').intent).toBe('GOODBYE');
      expect(detectIntent('bye').intent).toBe('GOODBYE');
      expect(detectIntent('ok got it').intent).toBe('GENERAL_CONVERSATION');
    });

    it('does not falsely match greeting words inside longer health questions', () => {
      expect(detectIntent('Hi, why do periods hurt?').intent).toBe(
        'MENSTRUAL_HEALTH',
      );
      expect(detectIntent('Which foods are high in iron?').intent).toBe(
        'NUTRITION_QUESTION',
      );
      expect(detectIntent('Hello, what are the signs of anemia?').intent).toBe(
        'ANEMIA_AWARENESS',
      );
      expect(detectIntent('Good morning, I have a stomach ache').intent).toBe(
        'HEALTH_QUESTION',
      );
    });

    it('classifies unknown non-health text as UNKNOWN', () => {
      expect(detectIntent('What is the capital of Mars?').intent).toBe(
        'UNKNOWN',
      );
    });
  });

  describe('Local greeting and conversation handlers', () => {
    it('returns warm localized greetings without network calls', () => {
      expect(handleGreeting('Hello', 'en').text).toContain('Welcome to Sakhi Care');
      expect(handleGreeting('Hi!', 'en').text).toContain('How are you doing today');
      expect(handleGreeting('Good morning', 'hi').text).toContain('सुप्रभात');
      expect(handleGreeting('Good morning', 'mr').text).toContain('शुभ सकाळ');
    });

    it('returns localized gratitude and goodbye responses', () => {
      expect(
        handleLocalConversation({
          intent: 'GRATITUDE',
          rawText: 'thank you',
          language: 'en',
          isOffline: true,
        }),
      ).toBe(GRATITUDE_RESPONSES.en);

      expect(
        handleLocalConversation({
          intent: 'GOODBYE',
          rawText: 'bye',
          language: 'hi',
          isOffline: true,
        }),
      ).toBe(GOODBYE_RESPONSES.hi);
    });
  });

  describe('Offline SQLite FAQ retrieval & fallback', () => {
    it('seeds FAQs into SQLite and retrieves relevant answers in en, hi, mr', async () => {
      const enRes = await searchOfflineKnowledge({
        query: 'Why do periods hurt?',
        language: 'en',
      });
      expect(enRes.matched).toBe(true);
      expect(enRes.answer.toLowerCase()).toContain('uterus');
      expect(enRes.sourceAttribution).toContain('Offline');

      const hiRes = await searchOfflineKnowledge({
        query: 'आयरन से भरपूर खाना',
        language: 'hi',
      });
      expect(hiRes.matched).toBe(true);
      expect(hiRes.answer).toContain('पालक');

      const mrRes = await searchOfflineKnowledge({
        query: 'ॲनिमियाची लक्षणे',
        language: 'mr',
      });
      expect(mrRes.matched).toBe(true);
      expect(mrRes.answer).toContain('ॲनिमिया');
    });

    it('returns the graceful offline fallback for unknown offline questions', async () => {
      const res = await searchOfflineKnowledge({
        query: 'Tell me about quantum physics',
        language: 'en',
      });
      expect(res.matched).toBe(false);
      expect(res.answer).toBe(OFFLINE_FALLBACK_RESPONSES.en);
    });

    it('persists and clears messages in SQLite know_more_messages', async () => {
      await knowMoreRepo.saveMessage({
        ownerUid: 'stu-1',
        sender: 'user',
        messageText: 'Why do periods hurt?',
      });
      await knowMoreRepo.saveMessage({
        ownerUid: 'stu-1',
        sender: 'assistant',
        messageText: 'Period cramps happen because...',
        intent: 'MENSTRUAL_HEALTH',
        responseMode: 'offline_faq',
      });

      const saved = await knowMoreRepo.getRecentMessages('stu-1');
      expect(saved).toHaveLength(2);
      expect(saved[0].sender).toBe('user');
      expect(saved[1].sender).toBe('assistant');

      await knowMoreRepo.clearMessages('stu-1');
      const afterClear = await knowMoreRepo.getRecentMessages('stu-1');
      expect(afterClear).toHaveLength(0);
    });
  });

  describe('Response dispatcher routing & safety', () => {
    it('routes greetings locally even when online and never invokes fetch', async () => {
      process.env.EXPO_PUBLIC_KNOW_MORE_RAG_URL = 'https://example.invalid/rag';
      const fetchSpy = jest.spyOn(globalThis, 'fetch');

      const res = await dispatchKnowMoreMessage({
        message: 'Hello!',
        language: 'en',
        isOffline: false,
      });

      expect(res.intent).toBe('GREETING');
      expect(res.mode).toBe('local');
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('routes online health questions to RAG and preserves remote attribution when configured', async () => {
      process.env.EXPO_PUBLIC_KNOW_MORE_RAG_URL = 'https://example.invalid/rag';
      jest.spyOn(globalThis, 'fetch').mockResolvedValue({
        ok: true,
        json: async () => ({
          answer:
            'Period cramps happen because your uterus contracts to shed its lining.',
          source: 'WHO Adolescent Health FAQ',
          followUp: 'Are your cramps usually mild, moderate or severe?',
        }),
      } as Response);

      const res = await dispatchKnowMoreMessage({
        message: 'Why do periods hurt?',
        language: 'en',
        isOffline: false,
      });

      expect(res.mode).toBe('online_rag');
      expect(res.sourceAttribution).toBe('WHO Adolescent Health FAQ');
      expect(res.followUpQuestion).toContain('mild, moderate or severe');
    });

    it('falls back gracefully to trusted local KB if remote RAG fails', async () => {
      process.env.EXPO_PUBLIC_KNOW_MORE_RAG_URL = 'https://example.invalid/rag';
      jest
        .spyOn(globalThis, 'fetch')
        .mockRejectedValue(new Error('Network timeout'));

      const rag = await queryOnlineRAG({
        query: 'What foods are rich in iron?',
        language: 'en',
      });

      expect(rag.retrievedFromRemote).toBe(false);
      expect(rag.answer).toContain('spinach');
      expect(rag.sourceAttribution).toContain('NHM');
    });

    it('routes offline health questions to SQLite FAQ and escalates urgent red flags', async () => {
      const res = await dispatchKnowMoreMessage({
        message: 'I am soaking a pad every 2 hours and passing large clots',
        language: 'en',
        isOffline: true,
      });

      expect(res.mode).toBe('offline_faq');
      expect(res.isSafetyEscalation).toBe(true);
      expect(res.text).toContain('PHC');
    });

    it('routes unknown offline messages to friendly offline fallback', async () => {
      const res = await dispatchKnowMoreMessage({
        message: 'Explain rocket propulsion',
        language: 'en',
        isOffline: true,
      });

      expect(res.intent).toBe('UNKNOWN');
      expect(res.mode).toBe('offline_fallback');
      expect(res.text).toBe(OFFLINE_FALLBACK_RESPONSES.en);
    });
  });
});
