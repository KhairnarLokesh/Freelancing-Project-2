import NetInfo from '@react-native-community/netinfo';
import * as Firestore from 'firebase/firestore';
import { closeDatabase, initDatabase } from '../src/db/database';
import { clinicalRepo } from '../src/db/repositories/clinicalRepo';
import { menstrualRepo } from '../src/db/repositories/menstrualRepo';
import { sessionRepo } from '../src/db/repositories/sessionRepo';
import { authService } from '../src/services/authService';
import { syncService } from '../src/services/syncService';

const mockDocs = (
  Firestore as unknown as { __mockDocs: Map<string, Record<string, unknown>> }
).__mockDocs;

describe('Firebase Auth, Admin Approval Gate & Two-Way Outbox Sync (SYNC-01..02)', () => {
  beforeEach(async () => {
    mockDocs.clear();
    await closeDatabase();
    (NetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('registers staff with status=pending and blocks sync until Admin approves', async () => {
    const db = await initDatabase();

    const reg = await authService.registerStaffUser({
      role: 'teacher',
      fullName: 'Sunita Bhosale',
      email: 'sunita@school.in',
      mobile: '+91 9800011122',
      staffId: 'T-3001',
      schoolOrOrg: 'Z.P. High School',
      password: 'password123',
    });

    expect(reg.ok).toBe(true);
    if (!reg.ok) return;
    expect(reg.profile.status).toBe('pending');
    const savedUserDoc = mockDocs.get(`users/${reg.profile.uid}`);
    expect(savedUserDoc?.status).toBe('pending');
    expect(
      Object.values(savedUserDoc ?? {}).some((v) => v === undefined),
    ).toBe(false);
    expect('organization' in (savedUserDoc ?? {})).toBe(false);

    // Pending user cannot sync clinical records
    const blockedSync = await syncService.syncOutboxWithFirestore(db);
    expect(blockedSync.ok).toBe(false);
    expect(blockedSync.message).toContain('pending Admin approval');
  });

  it('drains pending sync_outbox to Firestore and pulls remote updates after Admin approval', async () => {
    const db = await initDatabase();

    // Active approved Teacher session
    await sessionRepo.saveSession(
      {
        uid: 'uid-teacher-active',
        identifier: 'priya@school.in',
        role: 'teacher',
        schoolId: 'zp-high-school',
        status: 'active',
      },
      db,
    );

    // Local write creates pending sync_outbox row
    const baseline = await menstrualRepo.saveBaseline(
      {
        studentId: 'student-uuid-55',
        menarcheStarted: true,
        periodDurationDays: 5,
        periodDurationIsDefault: false,
        cycleLengthDays: 28,
        cycleLengthIsDefault: false,
        lmpDate: '2026-12-01',
        lmpUnknown: false,
      },
      db,
    );

    // Seed a remote student in Firestore waiting to be pulled
    mockDocs.set('schools/zp-high-school/students/remote-student-1', {
      id: 'remote-student-1',
      externalId: '9001',
      name: 'Radha Joshi',
      age: 14,
      classSection: '8-B',
      school: 'Z.P. High School',
      updatedAt: '2026-12-08T10:00:00.000Z',
    });

    const summary = await syncService.syncOutboxWithFirestore(db);
    expect(summary.ok).toBe(true);
    expect(summary.pushed).toBeGreaterThanOrEqual(1);
    expect(summary.pulled).toBeGreaterThanOrEqual(1);

    // Pushed doc landed in school-scoped Firestore collection
    const pushedDoc = mockDocs.get(
      `schools/zp-high-school/menstrual_baselines/${baseline.id}`,
    );
    expect(pushedDoc).toBeTruthy();

    // Local outbox drained
    const remainingPending = await clinicalRepo.getPendingOutboxRows(db);
    expect(remainingPending.length).toBe(0);

    // Pulled remote student merged into local SQLite
    const pulledStudent = await db.getFirstAsync<{ full_name: string }>(
      'SELECT full_name FROM students WHERE id = ?',
      'remote-student-1',
    );
    expect(pulledStudent?.full_name).toBe('Radha Joshi');
  });

  it('allows cached last signed-in user to log in offline and rejects uncached accounts', async () => {
    const db = await initDatabase();

    await sessionRepo.saveSession(
      {
        uid: 'uid-cached',
        identifier: 'priya@school.in',
        role: 'teacher',
        schoolId: 'zp-high-school',
        status: 'active',
      },
      db,
    );

    const okOffline = await authService.loginUser({
      identifier: 'priya@school.in',
      password: 'any',
      isOffline: true,
    });
    expect(okOffline.ok).toBe(true);
    if (okOffline.ok) {
      expect(okOffline.source).toBe('offline_cache');
      expect(okOffline.profile.role).toBe('teacher');
    }

    const rejectedOffline = await authService.loginUser({
      identifier: 'unknown@school.in',
      password: 'any',
      isOffline: true,
    });
    expect(rejectedOffline.ok).toBe(false);
  });

  it('skips cloud sync gracefully when NetInfo reports offline', async () => {
    const db = await initDatabase();
    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
      isConnected: false,
      isInternetReachable: false,
    });

    const res = await syncService.syncOutboxWithFirestore(db);
    expect(res.ok).toBe(false);
    expect(res.message).toContain('offline');
  });

  it('allows Teacher registration offline into local SQLite and verifies offline password on subsequent login', async () => {
    await initDatabase();
    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
      isConnected: false,
      isInternetReachable: false,
    });

    const reg = await authService.registerStaffUser({
      role: 'teacher',
      fullName: 'Priya Deshmukh',
      email: 'priya@school.in',
      mobile: '+91 9823012310',
      staffId: 'T-2041',
      schoolOrOrg: 'Z.P. High School',
      password: 'mypassword123',
    });

    expect(reg.ok).toBe(true);
    if (!reg.ok) return;
    expect(reg.source).toBe('offline_cache');
    expect(reg.profile.status).toBe('pending');

    const badLogin = await authService.loginUser({
      identifier: 'priya@school.in',
      password: 'wrongpassword',
      isOffline: true,
    });
    expect(badLogin.ok).toBe(false);

    const goodLogin = await authService.loginUser({
      identifier: 'priya@school.in',
      password: 'mypassword123',
      isOffline: true,
    });
    expect(goodLogin.ok).toBe(true);
  });

  it('allows Admin to pull live pending staff from Firestore /users and approve them to Cloud Firestore', async () => {
    const db = await initDatabase();

    await sessionRepo.saveSession(
      {
        uid: 'uid-admin-1',
        identifier: 'admin@sakhicare.in',
        role: 'admin',
        schoolId: 'zp-high-school',
        status: 'active',
      },
      db,
    );

    mockDocs.set('users/uid-teacher-pending', {
      uid: 'uid-teacher-pending',
      email: 'sunita@school.in',
      fullName: 'Sunita Bhosale',
      role: 'teacher',
      status: 'pending',
      schoolId: null,
      schoolName: 'Z.P. High School',
      assignedClasses: [],
      assignedSchools: [],
      updatedAt: '2026-12-09T10:00:00.000Z',
    });

    const fetchRes = await syncService.fetchRemoteUsersForAdmin(db);
    expect(fetchRes.ok).toBe(true);
    expect(fetchRes.count).toBe(1);

    const snapshot = await clinicalRepo.loadClinicalSnapshot(db);
    expect(snapshot.managedUsers).toHaveLength(1);
    expect(snapshot.managedUsers[0].name).toBe('Sunita Bhosale');
    expect(snapshot.managedUsers[0].status).toBe('Pending');

    await syncService.pushAdminUserApproval(
      {
        ...snapshot.managedUsers[0],
        status: 'Active',
        assignment: '8-B, 9-A',
      },
      db,
    );

    const updatedRemote = mockDocs.get('users/uid-teacher-pending');
    expect(updatedRemote?.status).toBe('active');
    expect(updatedRemote?.assignedClasses).toEqual(['8-B', '9-A']);
  });

  it('uploads pending offline staff registration to Firebase Auth and Firestore once back online', async () => {
    await initDatabase();
    (NetInfo.fetch as jest.Mock).mockResolvedValueOnce({
      isConnected: false,
      isInternetReachable: false,
    });

    const offlineReg = await authService.registerStaffUser({
      role: 'teacher',
      fullName: 'Kavita Deshpande',
      email: 'kavita@school.in',
      mobile: '+91 9823012399',
      staffId: 'T-4001',
      schoolOrOrg: 'Z.P. High School',
      password: 'secret123',
    });
    expect(offlineReg.ok).toBe(true);
    expect(await authService.hasPendingOfflineRegistration()).toBe(true);

    // Reconnect online and upload registration
    (NetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });

    const uploadRes = await authService.syncPendingOfflineRegistration('secret123');
    expect(uploadRes.ok).toBe(true);
    if (!uploadRes.ok) return;
    expect(uploadRes.source).toBe('firebase');
    expect(uploadRes.profile.status).toBe('pending');
    expect(mockDocs.get(`users/${uploadRes.profile.uid}`)?.email).toBe(
      'kavita@school.in',
    );
    expect(await authService.hasPendingOfflineRegistration()).toBe(false);
  });
});
