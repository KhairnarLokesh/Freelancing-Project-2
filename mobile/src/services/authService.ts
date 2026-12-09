import NetInfo from '@react-native-community/netinfo';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserRole } from '../types/navigation';
import { initDatabase } from '../db/database';
import { localAccountsRepo } from '../db/repositories/localAccountsRepo';
import { sessionRepo } from '../db/repositories/sessionRepo';
import { settingsRepo } from '../db/repositories/settingsRepo';
import { generateUuidV4, nowIsoUtc } from '../db/types';
import {
  isValidEmail,
  normalizePhone,
  studentUsernameToEmail,
  toStudentUsername,
} from '../utils/authIdentifiers';
import {
  disposeProvisionerApp,
  getFirebaseAuth,
  getFirebaseDb,
  getProvisionerInstances,
  stripUndefined,
} from './firebase';

export type AccountApprovalStatus = 'pending' | 'active' | 'blocked';

export interface RemoteUserProfile {
  uid: string;
  email: string;
  fullName: string;
  mobile?: string;
  username?: string;
  studentRecordId?: string;
  role: UserRole;
  status: AccountApprovalStatus;
  schoolId: string | null;
  schoolName?: string;
  organization?: string;
  assignedClasses: string[];
  assignedSchools: string[];
  staffId?: string;
  studentId?: string;
  classSection?: string;
  updatedAt: string;
}

export type AuthResult =
  | {
      ok: true;
      profile: RemoteUserProfile;
      source: 'firebase' | 'offline_cache';
    }
  | {
      ok: false;
      error: string;
    };

export interface ProvisionStudentResult {
  ok: true;
  uid: string;
  username: string;
  authEmail: string;
  pin: string;
  provisionedOnline: boolean;
}

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  healthcare_worker: 'Healthcare Worker',
  admin: 'Administrator',
};

export function toSchoolId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || 'zp-high-school';
}

function inferRoleFromEmail(email: string): UserRole {
  const lower = email.toLowerCase();
  if (lower.includes('health') || lower.includes('phc') || lower.includes('asha')) {
    return 'healthcare_worker';
  }
  if (lower.includes('student')) return 'student';
  if (lower.includes('admin')) return 'admin';
  return 'teacher';
}

function mapFirebaseAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid login ID or password.';
    case 'auth/email-already-in-use':
      return 'An account with this ID or email already exists.';
    case 'auth/weak-password':
      return 'Password / PIN must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address or student username.';
    case 'auth/network-request-failed':
      return 'Network unavailable. Check your connection or use your cached offline account.';
    default:
      return (err as { message?: string })?.message || 'Authentication failed.';
  }
}

export const authService = {
  async loginUser(params: {
    identifier: string;
    password: string;
    isOffline: boolean;
    expectedRole?: UserRole;
  }): Promise<AuthResult> {
    const cleanId = params.identifier.trim();
    const { expectedRole } = params;
    await initDatabase();

    // Validate email format early for staff roles (unless a cached account matches)
    const localLookup = await localAccountsRepo.findByLoginInput({
      identifier: cleanId,
      role: expectedRole,
    });
    if (localLookup.kind === 'ambiguous') {
      return {
        ok: false,
        error:
          'Multiple students share this mobile number. Please enter your unique Student Username (e.g., ananya1042).',
      };
    }

    if (
      expectedRole &&
      expectedRole !== 'student' &&
      !isValidEmail(cleanId) &&
      localLookup.kind !== 'found'
    ) {
      return {
        ok: false,
        error: `Please enter a valid ${ROLE_LABELS[expectedRole]} email address.`,
      };
    }

    if (params.isOffline) {
      if (localLookup.kind === 'found') {
        const acct = localLookup.account;
        if (acct.offline_pin_hash) {
          const pinOk = await localAccountsRepo.verifyAccountPin(
            acct,
            params.password,
          );
          if (!pinOk) {
            return {
              ok: false,
              error: 'Incorrect password or PIN for offline account.',
            };
          }
        }
        if (acct.status === 'blocked') {
          return {
            ok: false,
            error: 'Your account has been suspended by an administrator.',
          };
        }
        const role = acct.role as UserRole;
        if (expectedRole && role !== expectedRole) {
          return {
            ok: false,
            error: `This account belongs to ${ROLE_LABELS[role]}. Go back and select ${ROLE_LABELS[role]}.`,
          };
        }

        await sessionRepo.saveSession({
          uid: acct.uid,
          identifier: acct.username ?? acct.auth_email,
          role,
          schoolId: acct.school_id,
          status: acct.status,
          offlinePin: params.password,
        });

        return {
          ok: true,
          source: 'offline_cache',
          profile: {
            uid: acct.uid,
            email: acct.auth_email,
            username: acct.username ?? undefined,
            fullName: acct.full_name,
            mobile: acct.phone_normalized ?? undefined,
            studentId: acct.external_id ?? undefined,
            studentRecordId: acct.student_record_id ?? undefined,
            role,
            status: acct.status as AccountApprovalStatus,
            schoolId: acct.school_id,
            schoolName: acct.school_name ?? undefined,
            assignedClasses: [],
            assignedSchools: [],
            updatedAt: acct.updated_at,
          },
        };
      }

      const cached = await sessionRepo.getActiveSession();
      if (
        cached &&
        cached.identifier.toLowerCase() === cleanId.toLowerCase()
      ) {
        if (cached.offline_pin_hash) {
          const pinOk = await sessionRepo.verifySessionPin(params.password);
          if (!pinOk) {
            return {
              ok: false,
              error: 'Incorrect password for cached offline account.',
            };
          }
        }
        if (cached.status === 'blocked') {
          return {
            ok: false,
            error: 'Your account has been suspended by an administrator.',
          };
        }
        const cachedRole = cached.role as UserRole;
        if (expectedRole && cachedRole !== expectedRole) {
          return {
            ok: false,
            error: `This account belongs to ${ROLE_LABELS[cachedRole]}. Go back and select ${ROLE_LABELS[cachedRole]}.`,
          };
        }
        return {
          ok: true,
          source: 'offline_cache',
          profile: {
            uid: cached.uid,
            email: cached.identifier,
            fullName: cached.identifier,
            role: cachedRole,
            status: cached.status as AccountApprovalStatus,
            schoolId: cached.school_id,
            assignedClasses: [],
            assignedSchools: [],
            updatedAt: cached.updated_at,
          },
        };
      }

      return {
        ok: false,
        error:
          expectedRole === 'student'
            ? 'Offline mode: Ask your Teacher to add you on this device first, or connect once to sign in.'
            : 'Offline mode: Only previously signed-in accounts can log in without internet.',
      };
    }

    // Online path: resolve student username/phone -> auth email cleanly
    let loginEmail = cleanId;
    if (localLookup.kind === 'found') {
      loginEmail = localLookup.account.auth_email;
    } else if (expectedRole === 'student' && !cleanId.includes('@')) {
      const digitsOnly = normalizePhone(cleanId);
      // If user typed a pure 10-digit phone number that wasn't cached locally yet,
      // reject clearly rather than generating an invalid random email guess.
      if (digitsOnly.length >= 10 && digitsOnly === cleanId.replace(/[\s+\-()]/g, '')) {
        return {
          ok: false,
          error:
            'No local student matched this mobile number yet. Enter your Student Username (e.g., ananya1042) to sign in.',
        };
      }
      loginEmail = studentUsernameToEmail(cleanId);
    }

    try {
      const auth = getFirebaseAuth();
      const db = getFirebaseDb();
      let cred;
      try {
        cred = await signInWithEmailAndPassword(
          auth,
          loginEmail,
          params.password,
        );
      } catch (signInErr) {
        const errCode = (signInErr as { code?: string })?.code ?? '';
        const pendingRaw = await settingsRepo.getSetting(
          'pending_offline_registration',
        );
        if (
          pendingRaw &&
          (errCode === 'auth/user-not-found' ||
            errCode === 'auth/invalid-credential')
        ) {
          const pending = JSON.parse(pendingRaw) as {
            email?: string;
          };
          if (pending.email?.toLowerCase() === loginEmail.toLowerCase()) {
            const pinOk = await sessionRepo.verifySessionPin(params.password);
            if (pinOk) {
              return this.syncPendingOfflineRegistration(params.password);
            }
          }
        }
        throw signInErr;
      }

      const uid = cred.user.uid;
      const userSnap = await getDoc(doc(db, 'users', uid));

      let profile: RemoteUserProfile;
      if (userSnap.exists()) {
        const data = userSnap.data() as Partial<RemoteUserProfile>;
        profile = {
          uid,
          email: data.email ?? loginEmail,
          fullName: data.fullName ?? loginEmail,
          mobile: data.mobile,
          username: data.username,
          studentId: data.studentId,
          studentRecordId: data.studentRecordId,
          role: (data.role as UserRole) ?? inferRoleFromEmail(loginEmail),
          status: (data.status as AccountApprovalStatus) ?? 'pending',
          schoolId: data.schoolId ?? null,
          schoolName: data.schoolName,
          organization: data.organization,
          assignedClasses: data.assignedClasses ?? [],
          assignedSchools: data.assignedSchools ?? [],
          updatedAt: data.updatedAt ?? nowIsoUtc(),
        };
      } else {
        const inferredRole = expectedRole ?? inferRoleFromEmail(loginEmail);
        profile = {
          uid,
          email: loginEmail,
          fullName: loginEmail,
          role: inferredRole,
          status:
            inferredRole === 'student' || inferredRole === 'admin'
              ? 'active'
              : 'pending',
          schoolId: 'zp-high-school',
          assignedClasses: [],
          assignedSchools: [],
          updatedAt: nowIsoUtc(),
        };
        await setDoc(doc(db, 'users', uid), stripUndefined(profile));
      }

      if (expectedRole && profile.role !== expectedRole) {
        await signOut(auth);
        return {
          ok: false,
          error: `This account belongs to ${ROLE_LABELS[profile.role]}. Go back and select ${ROLE_LABELS[profile.role]}.`,
        };
      }

      if (profile.status === 'blocked') {
        await signOut(auth);
        return {
          ok: false,
          error: 'Your account has been suspended by an administrator.',
        };
      }

      const sessionIdentifier = profile.username ?? profile.email;
      await sessionRepo.saveSession({
        uid: profile.uid,
        identifier: sessionIdentifier,
        role: profile.role,
        schoolId: profile.schoolId,
        status: profile.status,
        offlinePin: params.password,
      });

      await localAccountsRepo.upsertAccount({
        uid: profile.uid,
        authEmail: profile.email,
        username:
          profile.username ??
          (profile.role === 'student'
            ? profile.email.split('@')[0]
            : undefined),
        phone: profile.mobile,
        externalId: profile.studentId ?? profile.staffId,
        fullName: profile.fullName,
        role: profile.role,
        schoolId: profile.schoolId,
        schoolName: profile.schoolName ?? profile.organization,
        status: profile.status,
        offlinePin: params.password,
        studentRecordId:
          profile.studentRecordId ??
          (localLookup.kind === 'found'
            ? localLookup.account.student_record_id
            : undefined),
      });

      return { ok: true, profile, source: 'firebase' };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  },

  /**
   * Registers a Teacher or Healthcare Worker into `status: 'pending'` (Admin Gate).
   */
  async registerStaffUser(params: {
    role: 'teacher' | 'healthcare_worker';
    fullName: string;
    email: string;
    mobile: string;
    staffId: string;
    schoolOrOrg: string;
    password: string;
  }): Promise<AuthResult> {
    await initDatabase();
    const now = nowIsoUtc();

    const saveOfflinePendingStaff = async (): Promise<AuthResult> => {
      const localUid = generateUuidV4();
      const schoolId = toSchoolId(params.schoolOrOrg);
      const offlineProfile: RemoteUserProfile = {
        uid: localUid,
        email: params.email.trim(),
        fullName: params.fullName.trim(),
        mobile: params.mobile.trim(),
        role: params.role,
        status: 'pending',
        schoolId,
        ...(params.role === 'teacher'
          ? { schoolName: params.schoolOrOrg.trim() }
          : { organization: params.schoolOrOrg.trim() }),
        assignedClasses: [],
        assignedSchools: [],
        staffId: params.staffId.trim(),
        updatedAt: now,
      };

      await sessionRepo.saveSession({
        uid: localUid,
        identifier: offlineProfile.email,
        role: params.role,
        schoolId,
        status: 'pending',
        offlinePin: params.password,
      });
      await localAccountsRepo.upsertAccount({
        uid: localUid,
        authEmail: offlineProfile.email,
        phone: offlineProfile.mobile,
        externalId: offlineProfile.staffId,
        fullName: offlineProfile.fullName,
        role: params.role,
        schoolId,
        schoolName: params.schoolOrOrg.trim(),
        status: 'pending',
        offlinePin: params.password,
        pendingFirebaseProvision: true,
      });
      await settingsRepo.setSetting(
        'pending_offline_registration',
        JSON.stringify({
          uid: localUid,
          email: offlineProfile.email,
          fullName: offlineProfile.fullName,
          mobile: offlineProfile.mobile,
          role: params.role,
          staffId: offlineProfile.staffId,
          schoolOrOrg: params.schoolOrOrg.trim(),
          createdAt: now,
        }),
      );

      return { ok: true, profile: offlineProfile, source: 'offline_cache' };
    };

    const net = await NetInfo.fetch();
    const online = Boolean(net.isConnected && net.isInternetReachable !== false);
    if (!online) {
      return saveOfflinePendingStaff();
    }

    try {
      const auth = getFirebaseAuth();
      const db = getFirebaseDb();
      const cred = await createUserWithEmailAndPassword(
        auth,
        params.email.trim(),
        params.password,
      );
      const uid = cred.user.uid;
      const derivedSchoolId = toSchoolId(params.schoolOrOrg);

      const profile: RemoteUserProfile = {
        uid,
        email: params.email.trim(),
        fullName: params.fullName.trim(),
        mobile: params.mobile.trim(),
        role: params.role,
        status: 'pending', // Enforced by Firestore Security Rules
        schoolId: null,
        ...(params.role === 'teacher'
          ? { schoolName: params.schoolOrOrg.trim() }
          : { organization: params.schoolOrOrg.trim() }),
        assignedClasses: [],
        assignedSchools: [],
        staffId: params.staffId.trim(),
        updatedAt: now,
      };

      await setDoc(doc(db, 'users', uid), stripUndefined(profile));
      await sessionRepo.saveSession({
        uid,
        identifier: profile.email,
        role: profile.role,
        schoolId: derivedSchoolId,
        status: 'pending',
        offlinePin: params.password,
      });
      await localAccountsRepo.upsertAccount({
        uid,
        authEmail: profile.email,
        phone: profile.mobile,
        externalId: profile.staffId,
        fullName: profile.fullName,
        role: profile.role,
        schoolId: derivedSchoolId,
        schoolName: params.schoolOrOrg.trim(),
        status: 'pending',
        offlinePin: params.password,
      });

      return { ok: true, profile, source: 'firebase' };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/network-request-failed') {
        return saveOfflinePendingStaff();
      }
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  },

  /**
   * Teacher-led Student Credential Provisioning:
   * - Creates SQLite `local_accounts` row so student can immediately log in offline
   *   via Username (`ananya1042`) or Mobile Number.
   * - When online, creates her Firebase Auth + `/users/{uid}` doc using a secondary
   *   Firebase App instance so the active Teacher session is NEVER interrupted.
   */
  async provisionStudentAccount(params: {
    fullName: string;
    studentId: string;
    username?: string;
    pin: string;
    classSection: string;
    schoolName: string;
    schoolId?: string | null;
    guardianContact: string;
    studentRecordId: string;
  }): Promise<ProvisionStudentResult> {
    await initDatabase();
    const cleanUsername = (
      params.username?.trim() ||
      toStudentUsername(params.fullName, params.studentId)
    )
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    const authEmail = studentUsernameToEmail(cleanUsername);
    const resolvedSchoolId = params.schoolId || toSchoolId(params.schoolName);
    const now = nowIsoUtc();

    let uid = generateUuidV4();
    let provisionedOnline = false;

    const net = await NetInfo.fetch();
    const online = Boolean(net.isConnected && net.isInternetReachable !== false);

    if (online) {
      const { app: provApp, auth: provAuth, db: provDb } =
        getProvisionerInstances();
      try {
        const cred = await createUserWithEmailAndPassword(
          provAuth,
          authEmail,
          params.pin,
        );
        uid = cred.user.uid;
        const profile: RemoteUserProfile = {
          uid,
          email: authEmail,
          username: cleanUsername,
          fullName: params.fullName.trim(),
          mobile: normalizePhone(params.guardianContact) || params.guardianContact.trim(),
          role: 'student',
          status: 'active',
          schoolId: resolvedSchoolId,
          schoolName: params.schoolName.trim(),
          assignedClasses: [params.classSection.trim()],
          assignedSchools: [resolvedSchoolId],
          studentId: params.studentId.trim(),
          studentRecordId: params.studentRecordId,
          classSection: params.classSection.trim(),
          updatedAt: now,
        };
        await setDoc(doc(provDb, 'users', uid), stripUndefined(profile));
        await signOut(provAuth);
        provisionedOnline = true;
      } catch {
        // Offline / already exists / network error: local SQLite credential still succeeds
      } finally {
        await disposeProvisionerApp(provApp);
      }
    }

    await localAccountsRepo.upsertAccount({
      uid,
      authEmail,
      username: cleanUsername,
      phone: params.guardianContact,
      externalId: params.studentId,
      fullName: params.fullName.trim(),
      role: 'student',
      schoolId: resolvedSchoolId,
      schoolName: params.schoolName.trim(),
      status: 'active',
      offlinePin: params.pin,
      studentRecordId: params.studentRecordId,
      pendingFirebaseProvision: !provisionedOnline,
    });

    return {
      ok: true,
      uid,
      username: cleanUsername,
      authEmail,
      pin: params.pin,
      provisionedOnline,
    };
  },

  async registerStudentUser(params: {
    fullName: string;
    studentId: string;
    classSection: string;
    school: string;
    guardianContact: string;
    password: string;
  }): Promise<AuthResult> {
    await initDatabase();
    const username = toStudentUsername(params.fullName, params.studentId);
    const authEmail = studentUsernameToEmail(username);
    const schoolId = toSchoolId(params.school);

    const net = await NetInfo.fetch();
    const online = Boolean(net.isConnected && net.isInternetReachable !== false);

    const saveOfflineStudent = async (): Promise<AuthResult> => {
      const uid = generateUuidV4();
      const now = nowIsoUtc();
      const offlineProfile: RemoteUserProfile = {
        uid,
        email: authEmail,
        username,
        fullName: params.fullName.trim(),
        mobile: normalizePhone(params.guardianContact) || params.guardianContact.trim(),
        role: 'student',
        status: 'active',
        schoolId,
        schoolName: params.school.trim(),
        assignedClasses: [params.classSection.trim()],
        assignedSchools: [schoolId],
        studentId: params.studentId.trim(),
        classSection: params.classSection.trim(),
        updatedAt: now,
      };
      await sessionRepo.saveSession({
        uid,
        identifier: username,
        role: 'student',
        schoolId,
        status: 'active',
        offlinePin: params.password,
      });
      await localAccountsRepo.upsertAccount({
        uid,
        authEmail,
        username,
        phone: params.guardianContact,
        externalId: params.studentId,
        fullName: params.fullName.trim(),
        role: 'student',
        schoolId,
        schoolName: params.school.trim(),
        status: 'active',
        offlinePin: params.password,
        pendingFirebaseProvision: true,
      });
      return { ok: true, profile: offlineProfile, source: 'offline_cache' };
    };

    if (!online) {
      return saveOfflineStudent();
    }

    try {
      const auth = getFirebaseAuth();
      const db = getFirebaseDb();
      const cred = await createUserWithEmailAndPassword(
        auth,
        authEmail,
        params.password,
      );
      const uid = cred.user.uid;
      const now = nowIsoUtc();

      const profile: RemoteUserProfile = {
        uid,
        email: authEmail,
        username,
        fullName: params.fullName.trim(),
        mobile: normalizePhone(params.guardianContact) || params.guardianContact.trim(),
        role: 'student',
        status: 'active',
        schoolId,
        schoolName: params.school.trim(),
        assignedClasses: [params.classSection.trim()],
        assignedSchools: [schoolId],
        studentId: params.studentId.trim(),
        classSection: params.classSection.trim(),
        updatedAt: now,
      };

      await setDoc(doc(db, 'users', uid), stripUndefined(profile));
      await sessionRepo.saveSession({
        uid,
        identifier: username,
        role: 'student',
        schoolId,
        status: 'active',
        offlinePin: params.password,
      });
      await localAccountsRepo.upsertAccount({
        uid,
        authEmail,
        username,
        phone: params.guardianContact,
        externalId: params.studentId,
        fullName: params.fullName.trim(),
        role: 'student',
        schoolId,
        schoolName: params.school.trim(),
        status: 'active',
        offlinePin: params.password,
      });

      return { ok: true, profile, source: 'firebase' };
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/network-request-failed') {
        return saveOfflineStudent();
      }
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  },

  async hasPendingOfflineRegistration(): Promise<boolean> {
    await initDatabase();
    const raw = await settingsRepo.getSetting('pending_offline_registration');
    return Boolean(raw);
  },

  /**
   * Uploads an offline-created Teacher or Healthcare Worker registration
   * to Firebase Auth & Firestore `/users/{uid}` once internet is available.
   */
  async syncPendingOfflineRegistration(password: string): Promise<AuthResult> {
    await initDatabase();
    const net = await NetInfo.fetch();
    const online = Boolean(net.isConnected && net.isInternetReachable !== false);
    if (!online) {
      return {
        ok: false,
        error: 'Still offline. Connect to Wi-Fi or mobile data to upload your registration.',
      };
    }

    const raw = await settingsRepo.getSetting('pending_offline_registration');
    if (!raw) {
      return {
        ok: false,
        error: 'No pending offline registration found on this device.',
      };
    }

    const pending = JSON.parse(raw) as {
      email: string;
      fullName: string;
      mobile: string;
      role: 'teacher' | 'healthcare_worker';
      staffId: string;
      schoolOrOrg: string;
    };

    const pinOk = await sessionRepo.verifySessionPin(password);
    if (!pinOk) {
      return {
        ok: false,
        error: 'Incorrect password. Enter the password you used when registering offline.',
      };
    }

    const res = await this.registerStaffUser({
      role: pending.role,
      fullName: pending.fullName,
      email: pending.email,
      mobile: pending.mobile,
      staffId: pending.staffId,
      schoolOrOrg: pending.schoolOrOrg,
      password,
    });

    if (res.ok && res.source === 'firebase') {
      await settingsRepo.setSetting('pending_offline_registration', '');
    }
    return res;
  },

  async refreshApprovalStatus(uid: string): Promise<AuthResult> {
    await initDatabase();
    try {
      const db = getFirebaseDb();
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) {
        return { ok: false, error: 'User profile not found in Firestore.' };
      }
      const data = snap.data() as RemoteUserProfile;
      await sessionRepo.saveSession({
        uid: data.uid ?? uid,
        identifier: data.email,
        role: data.role,
        schoolId: data.schoolId ?? null,
        status: data.status,
      });
      return { ok: true, profile: { ...data, uid }, source: 'firebase' };
    } catch (err) {
      return { ok: false, error: mapFirebaseAuthError(err) };
    }
  },

  async logout(): Promise<void> {
    try {
      const auth = getFirebaseAuth();
      await signOut(auth);
    } catch {
      // Offline or uninitialized auth
    }
    await initDatabase();
    await sessionRepo.clearSession();
  },
};
