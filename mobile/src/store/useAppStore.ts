import { create } from 'zustand';
import type {
  RegisterableRole,
  SupportedLanguage,
  UserRole,
} from '../types/navigation';
import { initDatabase } from '../db/database';
import { settingsRepo } from '../db/repositories/settingsRepo';
import { localAccountsRepo } from '../db/repositories/localAccountsRepo';
import { sessionRepo } from '../db/repositories/sessionRepo';

export interface ActiveUserSession {
  uid: string;
  identifier: string;
  role: UserRole;
  status: string;
  schoolId?: string | null;
  schoolName?: string | null;
  studentRecordId?: string | null;
}

interface AppState {
  language: SupportedLanguage;
  languageHydrated: boolean;
  dbReady: boolean;
  isOffline: boolean;
  selectedRegisterRole: RegisterableRole;
  activeUser: ActiveUserSession | null;

  hydrateLanguage: () => Promise<SupportedLanguage>;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  setIsOffline: (offline: boolean) => void;
  setSelectedRegisterRole: (role: RegisterableRole) => void;
  setAuthenticatedUser: (user: ActiveUserSession) => void;
  logoutUser: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  language: 'en',
  languageHydrated: false,
  dbReady: false,
  isOffline: true,
  selectedRegisterRole: 'teacher',
  activeUser: null,

  hydrateLanguage: async () => {
    try {
      await initDatabase();
      const [savedLang, savedSession] = await Promise.all([
        settingsRepo.getLanguageCode(),
        sessionRepo.getActiveSession(),
      ]);
      const savedLocal = savedSession
        ? await localAccountsRepo.getByUid(savedSession.uid).catch(() => null)
        : null;

      const resolvedLang: SupportedLanguage = savedLang ?? 'en';
      set({
        language: resolvedLang,
        languageHydrated: true,
        dbReady: true,
        activeUser: savedSession
          ? {
              uid: savedSession.uid,
              identifier: savedSession.identifier,
              role: savedSession.role as UserRole,
              status: savedSession.status,
              schoolId: savedSession.school_id,
              schoolName: savedLocal?.school_name ?? null,
              studentRecordId: savedLocal?.student_record_id ?? null,
            }
          : null,
      });
      return resolvedLang;
    } catch {
      set({ languageHydrated: true });
      return 'en';
    }
  },

  setLanguage: async (lang) => {
    set({ language: lang });
    try {
      await initDatabase();
      await settingsRepo.setLanguageCode(lang);
    } catch {
      // Non-fatal in test/preview environments without native SQLite
    }
  },

  setIsOffline: (offline) => set({ isOffline: offline }),

  setSelectedRegisterRole: (role) => set({ selectedRegisterRole: role }),

  setAuthenticatedUser: (user) => set({ activeUser: user }),

  logoutUser: () => {
    set({ activeUser: null });
    void initDatabase()
      .then(() => sessionRepo.clearSession())
      .catch(() => undefined);
  },
}));
