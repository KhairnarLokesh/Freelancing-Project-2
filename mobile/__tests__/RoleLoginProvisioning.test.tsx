import NetInfo from '@react-native-community/netinfo';
import * as Firestore from 'firebase/firestore';
import { closeDatabase, initDatabase } from '../src/db/database';
import { localAccountsRepo } from '../src/db/repositories/localAccountsRepo';
import { authService } from '../src/services/authService';
import { useAppStore } from '../src/store/useAppStore';
import { useClinicalStore } from '../src/store/useClinicalStore';
import {
  generateDefaultStudentPin,
  normalizePhone,
  toStudentUsername,
} from '../src/utils/authIdentifiers';

const mockDocs = (
  Firestore as unknown as { __mockDocs: Map<string, Record<string, unknown>> }
).__mockDocs;

describe('Role-First Login & Teacher-Led Student Provisioning (Phase 4)', () => {
  beforeEach(async () => {
    mockDocs.clear();
    await closeDatabase();
    (NetInfo.fetch as jest.Mock).mockResolvedValue({
      isConnected: true,
      isInternetReachable: true,
    });
    useAppStore.setState({
      activeUser: {
        uid: 'uid-teacher-pvg',
        identifier: 'meera@pvgcoe.edu',
        role: 'teacher',
        status: 'active',
        schoolId: 'pvgcoe',
        schoolName: 'PVGCOE',
      },
      isOffline: false,
    });
  });

  afterEach(async () => {
    await closeDatabase();
  });

  it('generates clean memorable student usernames and canonical phone numbers', () => {
    expect(toStudentUsername('Ananya Patil', '1042')).toBe('ananya1042');
    expect(toStudentUsername('  Kavita  Deshmukh', 'STU-88')).toBe(
      'kavitastu88',
    );
    expect(normalizePhone('+91 90217-96430')).toBe('9021796430');
    expect(generateDefaultStudentPin('+919021796430', '1042')).toBe('796430');
  });

  it('lets Teacher provision a Student inheriting Teacher school and login both online and offline via username or mobile', async () => {
    await initDatabase();

    // 1. Teacher saves wizard student inheriting PVGCOE
    const store = useClinicalStore.getState();
    store.resetWizardDraft();
    expect(useClinicalStore.getState().wizardDraft.school).toBe('PVGCOE');

    store.updateWizardDraft({
      name: 'Riya Sharma',
      studentId: '1042',
      className: '9',
      section: 'A',
      guardianContact: '+91 9021796430',
      studentPin: '456789',
    });

    const created = useClinicalStore.getState().saveWizardStudent();
    expect(created.school).toBe('PVGCOE');

    const creds = useClinicalStore.getState().lastProvisionedCredentials;
    expect(creds?.username).toBe('riya1042');
    expect(creds?.pin).toBe('456789');

    // Allow background persistence + secondary provisioner to finish
    await new Promise((r) => setTimeout(r, 80));

    // Firestore /users/{uid} should hold student role & PVGCOE school
    const remoteEntries = Array.from(mockDocs.entries()).filter(
      ([k, v]) => k.startsWith('users/') && v.role === 'student',
    );
    expect(remoteEntries.length).toBe(1);
    expect(remoteEntries[0][1].schoolName).toBe('PVGCOE');
    expect(remoteEntries[0][1].username).toBe('riya1042');

    // 2. Teacher logs out; Student logs in OFFLINE using memorable username (`riya1042`)
    await authService.logout();
    const offlineByUsername = await authService.loginUser({
      identifier: 'riya1042',
      password: '456789',
      isOffline: true,
      expectedRole: 'student',
    });
    expect(offlineByUsername.ok).toBe(true);
    if (offlineByUsername.ok) {
      expect(offlineByUsername.profile.role).toBe('student');
      expect(offlineByUsername.profile.schoolName).toBe('PVGCOE');
      expect(offlineByUsername.profile.studentRecordId).toBe(created.id);
    }

    // 3. Logout again and log in OFFLINE using mobile number (`9021796430`)
    await authService.logout();
    const offlineByPhone = await authService.loginUser({
      identifier: '9021796430',
      password: '456789',
      isOffline: true,
      expectedRole: 'student',
    });
    expect(offlineByPhone.ok).toBe(true);

    // 4. Online login via mobile resolves locally to `riya1042@student.sakhicare.in` without invalid-email
    const onlineByPhone = await authService.loginUser({
      identifier: '+91 9021796430',
      password: '456789',
      isOffline: false,
      expectedRole: 'student',
    });
    expect(onlineByPhone.ok).toBe(true);
  });

  it('rejects ambiguous shared guardian mobile number and prompts for unique Student Username', async () => {
    await initDatabase();
    await localAccountsRepo.upsertAccount({
      uid: 'u-sis-1',
      authEmail: 'sita101@student.sakhicare.in',
      username: 'sita101',
      phone: '+919800011223',
      fullName: 'Sita Kale',
      role: 'student',
      offlinePin: '111222',
    });
    await localAccountsRepo.upsertAccount({
      uid: 'u-sis-2',
      authEmail: 'gita102@student.sakhicare.in',
      username: 'gita102',
      phone: '9800011223',
      fullName: 'Gita Kale',
      role: 'student',
      offlinePin: '333444',
    });

    const ambiguousRes = await authService.loginUser({
      identifier: '9800011223',
      password: '111222',
      isOffline: true,
      expectedRole: 'student',
    });
    expect(ambiguousRes.ok).toBe(false);
    if (!ambiguousRes.ok) {
      expect(ambiguousRes.error).toContain('Multiple students share this mobile');
    }

    const specificRes = await authService.loginUser({
      identifier: 'gita102',
      password: '333444',
      isOffline: true,
      expectedRole: 'student',
    });
    expect(specificRes.ok).toBe(true);
    if (specificRes.ok) {
      expect(specificRes.profile.fullName).toBe('Gita Kale');
    }
  });

  it('blocks login when selected Login Role does not match account role', async () => {
    await initDatabase();
    mockDocs.set('users/uid-meera@pvgcoe.edu', {
      uid: 'uid-meera@pvgcoe.edu',
      email: 'meera@pvgcoe.edu',
      fullName: 'Meera Joshi',
      role: 'teacher',
      status: 'active',
      schoolId: 'pvgcoe',
      assignedClasses: ['8-B'],
      assignedSchools: [],
      updatedAt: '2026-12-09T00:00:00.000Z',
    });

    const wrongRole = await authService.loginUser({
      identifier: 'meera@pvgcoe.edu',
      password: 'password123',
      isOffline: false,
      expectedRole: 'student',
    });
    expect(wrongRole.ok).toBe(false);
    if (!wrongRole.ok) {
      expect(wrongRole.error).toContain('belongs to Teacher');
    }
  });
});
