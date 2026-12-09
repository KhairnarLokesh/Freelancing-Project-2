import NetInfo from '@react-native-community/netinfo';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import type { UserRole } from '../types/navigation';
import { initDatabase } from '../db/database';
import { sessionRepo } from '../db/repositories/sessionRepo';
import { settingsRepo } from '../db/repositories/settingsRepo';
import { generateUuidV4, nowIsoUtc } from '../db/types';
import { getFirebaseAuth, getFirebaseDb } from './firebase';

export type AccountApprovalStatus = 'pending' | 'active' | 'blocked';

export interface RemoteUserProfile {
  uid: string;
  email: string;
  fullName: string;
  mobile?: string;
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

export function toSchoolId(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return slug || 'zp-high-school';
}

/** Removes keys with `undefined` values because Firestore rejects `undefined` in `setDoc()`. */
function stripUndefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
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
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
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
  }): Promise<AuthResult> {
    const cleanId = params.identifier.trim();
    await initDatabase();

    if (params.isOffline) {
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
        return {
          ok: true,
          source: 'offline_cache',
          profile: {
            uid: cached.uid,
            email: cached.identifier,
            fullName: cached.identifier,
            role: cached.role as UserRole,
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
          'Offline mode: Only your last signed-in account can log in without internet. Connect to sign in.',
      };
    }

    try {
      const auth = getFirebaseAuth();
      const db = getFirebaseDb();
      let cred;
      try {
        cred = await signInWithEmailAndPassword(
          auth,
          cleanId,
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
            fullName?: string;
            mobile?: string;
            role?: 'teacher' | 'healthcare_worker';
            staffId?: string;
            schoolOrOrg?: string;
          };
          if (pending.email?.toLowerCase() === cleanId.toLowerCase()) {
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
          email: data.email ?? cleanId,
          fullName: data.fullName ?? cleanId,
          mobile: data.mobile,
          role: (data.role as UserRole) ?? inferRoleFromEmail(cleanId),
          status: (data.status as AccountApprovalStatus) ?? 'pending',
          schoolId: data.schoolId ?? null,
          schoolName: data.schoolName,
          organization: data.organization,
          assignedClasses: data.assignedClasses ?? [],
          assignedSchools: data.assignedSchools ?? [],
          updatedAt: data.updatedAt ?? nowIsoUtc(),
        };
      } else {
        const inferredRole = inferRoleFromEmail(cleanId);
        profile = {
          uid,
          email: cleanId,
          fullName: cleanId,
          role: inferredRole,
          status: inferredRole === 'student' || inferredRole === 'admin' ? 'active' : 'pending',
          schoolId: 'zp-high-school',
          assignedClasses: [],
          assignedSchools: [],
          updatedAt: nowIsoUtc(),
        };
        await setDoc(doc(db, 'users', uid), stripUndefined(profile));
      }

      if (profile.status === 'blocked') {
        await signOut(auth);
        return {
          ok: false,
          error: 'Your account has been suspended by an administrator.',
        };
      }

      await sessionRepo.saveSession({
        uid: profile.uid,
        identifier: profile.email,
        role: profile.role,
        schoolId: profile.schoolId,
        status: profile.status,
        offlinePin: params.password,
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
        schoolName:
          params.role === 'teacher' ? params.schoolOrOrg.trim() : undefined,
        organization:
          params.role === 'healthcare_worker'
            ? params.schoolOrOrg.trim()
            : undefined,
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

      const profile: RemoteUserProfile = {
        uid,
        email: params.email.trim(),
        fullName: params.fullName.trim(),
        mobile: params.mobile.trim(),
        role: params.role,
        status: 'pending', // Enforced by Firestore Security Rules
        schoolId: null,
        schoolName:
          params.role === 'teacher' ? params.schoolOrOrg.trim() : undefined,
        organization:
          params.role === 'healthcare_worker'
            ? params.schoolOrOrg.trim()
            : undefined,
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
        schoolId: null,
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

  async registerStudentUser(params: {
    fullName: string;
    studentId: string;
    classSection: string;
    school: string;
    guardianContact: string;
    password: string;
  }): Promise<AuthResult> {
    await initDatabase();
    const safeId = params.studentId
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
    const authEmail = `${safeId || 'student'}@student.sakhicare.in`;
    const schoolId = toSchoolId(params.school);

    const net = await NetInfo.fetch();
    const online = Boolean(net.isConnected && net.isInternetReachable !== false);

    const saveOfflineStudent = async (): Promise<AuthResult> => {
      const uid = generateUuidV4();
      const now = nowIsoUtc();
      const offlineProfile: RemoteUserProfile = {
        uid,
        email: authEmail,
        fullName: params.fullName.trim(),
        mobile: params.guardianContact.trim(),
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
        identifier: offlineProfile.fullName,
        role: 'student',
        schoolId,
        status: 'active',
        offlinePin: params.password,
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
        fullName: params.fullName.trim(),
        mobile: params.guardianContact.trim(),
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
        identifier: profile.fullName,
        role: 'student',
        schoolId,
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
