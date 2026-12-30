import type { SupportedLanguage } from '../../types/navigation';
import { getDatabase } from '../database';
import {
  generateUuidV4,
  nowIsoUtc,
  type KnowMoreChatRow,
  type KnowMoreFaqRow,
  type SQLiteAdapter,
} from '../types';
import { OFFLINE_FAQ_SEEDS } from '../../features/know-more/data/offlineFAQs';

export interface SaveKnowMoreMessageInput {
  id?: string;
  ownerUid: string;
  sender: 'user' | 'assistant';
  messageText: string;
  intent?: string | null;
  responseMode?: string | null;
  sourceAttribution?: string | null;
  followUpQuestion?: string | null;
  isSafetyEscalation?: boolean;
  createdAt?: string;
}

export const knowMoreRepo = {
  /**
   * Idempotently seeds approved offline FAQs into SQLite `know_more_faqs`
   * across all supported languages (en, hi, mr).
   */
  async ensureFaqsSeeded(dbOverride?: SQLiteAdapter): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    const countRow = await db.getFirstAsync<{ cnt: number }>(
      'SELECT COUNT(*) as cnt FROM know_more_faqs',
    );
    const expectedCount = OFFLINE_FAQ_SEEDS.length * 3;
    if ((countRow?.cnt ?? 0) >= expectedCount) {
      return;
    }

    const ts = nowIsoUtc();
    const languages: SupportedLanguage[] = ['en', 'hi', 'mr'];

    await db.withTransactionAsync(async () => {
      for (const seed of OFFLINE_FAQ_SEEDS) {
        for (const lang of languages) {
          const rowId = `${seed.id}:${lang}`;
          await db.runAsync(
            `INSERT INTO know_more_faqs (
              id, category, language, question, answer, follow_up,
              keywords_json, source_label, is_urgent, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              question = excluded.question,
              answer = excluded.answer,
              follow_up = excluded.follow_up,
              keywords_json = excluded.keywords_json,
              source_label = excluded.source_label,
              is_urgent = excluded.is_urgent,
              updated_at = excluded.updated_at`,
            rowId,
            seed.category,
            lang,
            seed.question[lang],
            seed.answer[lang],
            seed.followUp[lang],
            JSON.stringify(seed.keywords),
            seed.sourceLabel[lang],
            seed.isUrgent ? 1 : 0,
            ts,
          );
        }
      }
    });
  },

  async getFaqsByLanguage(
    language: SupportedLanguage,
    dbOverride?: SQLiteAdapter,
  ): Promise<KnowMoreFaqRow[]> {
    const db = dbOverride ?? (await getDatabase());
    await this.ensureFaqsSeeded(db);
    return db.getAllAsync<KnowMoreFaqRow>(
      `SELECT * FROM know_more_faqs WHERE language = ? ORDER BY rowid ASC`,
      language,
    );
  },

  async saveMessage(
    input: SaveKnowMoreMessageInput,
    dbOverride?: SQLiteAdapter,
  ): Promise<KnowMoreChatRow> {
    const db = dbOverride ?? (await getDatabase());
    const row: KnowMoreChatRow = {
      id: input.id ?? generateUuidV4(),
      owner_uid: input.ownerUid,
      sender: input.sender,
      message_text: input.messageText,
      intent: input.intent ?? null,
      response_mode: input.responseMode ?? null,
      source_attribution: input.sourceAttribution ?? null,
      follow_up_question: input.followUpQuestion ?? null,
      is_safety_escalation: input.isSafetyEscalation ? 1 : 0,
      created_at: input.createdAt ?? nowIsoUtc(),
    };

    await db.runAsync(
      `INSERT INTO know_more_messages (
        id, owner_uid, sender, message_text, intent, response_mode,
        source_attribution, follow_up_question, is_safety_escalation, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      row.id,
      row.owner_uid,
      row.sender,
      row.message_text,
      row.intent,
      row.response_mode,
      row.source_attribution,
      row.follow_up_question,
      row.is_safety_escalation,
      row.created_at,
    );

    return row;
  },

  async getRecentMessages(
    ownerUid: string,
    limit = 60,
    dbOverride?: SQLiteAdapter,
  ): Promise<KnowMoreChatRow[]> {
    const db = dbOverride ?? (await getDatabase());
    const rows = await db.getAllAsync<KnowMoreChatRow>(
      `SELECT * FROM know_more_messages
       WHERE owner_uid = ?
       ORDER BY created_at DESC, rowid DESC
       LIMIT ?`,
      ownerUid,
      limit,
    );
    return rows.reverse();
  },

  async clearMessages(
    ownerUid: string,
    dbOverride?: SQLiteAdapter,
  ): Promise<void> {
    const db = dbOverride ?? (await getDatabase());
    await db.runAsync(
      'DELETE FROM know_more_messages WHERE owner_uid = ?',
      ownerUid,
    );
  },
};
