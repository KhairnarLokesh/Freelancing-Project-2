import type { UserRole } from '../../types/navigation';
import { hashOfflinePin, verifyOfflinePin } from '../cryptoKey';
import { getDatabase } from '../database';
import {
  nowIsoUtc,
  type LocalAccountRow,
  type SQLiteAdapter,
} from '../types';
import { normalizePhone } from '../../utils/authIdentifiers';

export interface UpsertLocalAccountInput {
  uid: string;
  authEmail: string;
  username?: string | null;
  phone?: string | null;
  externalId?: string | null;
  fullName: string;
  role: UserRole;
  schoolId?: string | null;
  schoolName?: string | null;
  status?: string;
  offlinePin?: string | null;
  studentRecordId?: string | null;
  pendingFirebaseProvision?: boolean;
}

export type LocalAccountLookupResult =
  | { kind: 'found'; account: LocalAccountRow }
  | { kind: 'ambiguous'; matches: LocalAccountRow[] }
  | { kind: 'not_found' };

export const localAccountsRepo = {
  async upsertAccount(
    input: UpsertLocalAccountInput,
    dbOverride?: SQLiteAdapter,
  ): Promise<LocalAccountRow> {
    const db = dbOverride ?? (await getDatabase());
    const updatedAt = nowIsoUtc();
    const cleanEmail = input.authEmail.trim().toLowerCase();
    const cleanUsername = input.username
      ? input.username.trim().toLowerCase()
      : null;
    const phoneNorm = normalizePhone(input.phone) || null;
    const cleanExtId = input.externalId ? input.externalId.trim() : null;
    const pinHash = input.offlinePin
      ? await hashOfflinePin(input.offlinePin)
      : null;

    await db.runAsync(
      `INSERT INTO local_accounts (
        uid, auth_email, username, phone_normalized, external_id, full_name,
        role, school_id, school_name, status, offline_pin_hash,
        student_record_id, pending_firebase_provision, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(uid) DO UPDATE SET
        auth_email = excluded.auth_email,
        username = COALESCE(excluded.username, local_accounts.username),
        phone_normalized = COALESCE(excluded.phone_normalized, local_accounts.phone_normalized),
        external_id = COALESCE(excluded.external_id, local_accounts.external_id),
        full_name = excluded.full_name,
        role = excluded.role,
        school_id = COALESCE(excluded.school_id, local_accounts.school_id),
        school_name = COALESCE(excluded.school_name, local_accounts.school_name),
        status = excluded.status,
        offline_pin_hash = COALESCE(excluded.offline_pin_hash, local_accounts.offline_pin_hash),
        student_record_id = COALESCE(excluded.student_record_id, local_accounts.student_record_id),
        pending_firebase_provision = excluded.pending_firebase_provision,
        updated_at = excluded.updated_at`,
      input.uid,
      cleanEmail,
      cleanUsername,
      phoneNorm,
      cleanExtId,
      input.fullName.trim(),
      input.role,
      input.schoolId ?? null,
      input.schoolName ?? null,
      input.status ?? 'active',
      pinHash,
      input.studentRecordId ?? null,
      input.pendingFirebaseProvision ? 1 : 0,
      updatedAt,
    );

    const saved = await db.getFirstAsync<LocalAccountRow>(
      'SELECT * FROM local_accounts WHERE uid = ?',
      input.uid,
    );
    if (!saved) {
      throw new Error('Failed to persist local_accounts record.');
    }
    return saved;
  },

  async findByLoginInput(
    params: { identifier: string; role?: UserRole },
    dbOverride?: SQLiteAdapter,
  ): Promise<LocalAccountLookupResult> {
    const db = dbOverride ?? (await getDatabase());
    const raw = params.identifier.trim();
    if (!raw) return { kind: 'not_found' };

    const lower = raw.toLowerCase();
    const phoneNorm = normalizePhone(raw);
    const roleClause = params.role ? ' AND role = ?' : '';
    const roleArg = params.role ? [params.role] : [];

    // 1. Exact email or username match (always unique)
    const direct = await db.getAllAsync<LocalAccountRow>(
      `SELECT * FROM local_accounts WHERE (LOWER(auth_email) = ? OR LOWER(username) = ? OR LOWER(external_id) = ?)${roleClause}`,
      lower,
      lower,
      lower,
      ...roleArg,
    );
    if (direct.length === 1) {
      return { kind: 'found', account: direct[0] };
    }
    if (direct.length > 1) {
      return { kind: 'ambiguous', matches: direct };
    }

    // 2. Mobile number match (may match multiple siblings sharing a guardian phone)
    if (phoneNorm.length >= 7) {
      const byPhone = await db.getAllAsync<LocalAccountRow>(
        `SELECT * FROM local_accounts WHERE phone_normalized = ?${roleClause}`,
        phoneNorm,
        ...roleArg,
      );
      if (byPhone.length === 1) {
        return { kind: 'found', account: byPhone[0] };
      }
      if (byPhone.length > 1) {
        return { kind: 'ambiguous', matches: byPhone };
      }
    }

    return { kind: 'not_found' };
  },

  async getByUid(
    uid: string,
    dbOverride?: SQLiteAdapter,
  ): Promise<LocalAccountRow | null> {
    const db = dbOverride ?? (await getDatabase());
    return db.getFirstAsync<LocalAccountRow>(
      'SELECT * FROM local_accounts WHERE uid = ?',
      uid,
    );
  },

  async verifyAccountPin(
    account: LocalAccountRow,
    pin: string,
  ): Promise<boolean> {
    return verifyOfflinePin(pin, account.offline_pin_hash);
  },
};
