# SakhiCare — GSD Whole-System Code, Feature & Architecture Review

**Reviewed Branch:** `feature/student-period-tracker`  
**Parallel Branch Pending Merge:** `feature/offline-rag`  
**Audit Date:** 2026-12-09  
**Baseline Verification:** `tsc --noEmit` (0 errors), Jest (`5/5` suites, `19/19` tests passing)

---

## Executive Summary

SakhiCare already has a strong **offline-first UI + SQLite foundation**:
- **Entry & Pre-Info Flow:** Language selection (`EN`/`HI`/`MR`), role routing, and 4-step menstrual baseline onboarding (`menarche_started`, `lmp_unknown`, `*_is_default` flags preserved).
- **Student Period & Symptom Tracker (Phase 2):** Empathetic HMB screening (pad soaking, clots, flooding, >90-day amenorrhea, missed school days), symptom/diet check-in, live doctor-style red-flag suggestions, SQLite v2 persistence (`period_logs`, `symptom_logs`), and student-isolated reports.
- **Offline NHM/WHO PDF Reports (Phase 3):** Self-contained A4 HTML-to-PDF template (`reportPdfTemplate.ts`), `ReportPreviewScreen` with privacy redaction & collapsible sections, and `expo-print` + `expo-sharing` with `Print.printAsync` fallback.

Below are prioritized, actionable suggestions across **System Architecture**, **Clinical Features & UX**, and **Code Quality**, verified directly against the current source files.

---

## 1. System & Architecture Suggestions

### [Critical] Merge Divergent Feature Branches (`feature/offline-rag` + `feature/student-period-tracker`)
- **Finding:** `git branch -a` shows `feature/offline-rag` and `feature/student-period-tracker` are separate branches. On the current branch, [KnowMoreAssistantScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/clinical/KnowMoreAssistantScreen.tsx) still calls static keyword lookup `askKnowMore` in [useClinicalStore.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/store/useClinicalStore.ts#L706-L734).
- **Recommendation (GSD Phase 5 / Integration):** Merge `feature/offline-rag` into `main` (or rebase `feature/student-period-tracker` cleanly) and resolve `useClinicalStore` / `navigation.ts` / `jest.setup.js` so offline RAG, period tracking, and PDF reporting live together in one testable build.

### [Critical] Replace Demo Auth & Role Switcher Before School Pilot
- **Finding:** [LoginScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/LoginScreen.tsx#L31-L76) determines role via substring (`inferRoleFromIdentifier`), accepts any non-empty password, and renders demo role buttons; [SettingsScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/clinical/SettingsScreen.tsx#L12-L21) lets any user switch roles (`Teacher` / `Health Worker` / `Student` / `Admin`) freely.
- **Recommendation (GSD Phase 4):**
  1. Gate the demo role switcher behind `__DEV__` so it is stripped from production builds.
  2. Implement Teacher-issued **Student ID + 4-digit offline PIN** verification using `hashOfflinePin` / `verifyOfflinePin` already prepared in [cryptoKey.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/db/cryptoKey.ts#L34-L51).
  3. Integrate Firebase Auth (initial online verification) + signed local session expiry for offline re-entry.

### [High] Resolve Shared-Device Student Identity (`activeStudentId ?? students[0]`)
- **Finding:** [HealthReportsScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/clinical/HealthReportsScreen.tsx#L25) and [StudentDashboardScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/student/StudentDashboardScreen.tsx#L54-L56) fall back to `students[0]` when `activeStudentId` is `null` (for instance, if a student signs in via `Login` instead of completing Pre-Info onboarding).
- **Recommendation:** Bind `activeStudentId` from `activeUser.uid` / matched `external_id` on login. If no student profile matches yet, route to a **"Claim My Student Profile / Complete Pre-Info"** screen instead of loading `students[0]`.

### [High] Replace Simulated Sync (`simulateSyncNow`) with Real Outbox Worker
- **Finding:** [useClinicalStore.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/store/useClinicalStore.ts#L689-L704) and [SynchronizationStatusScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/clinical/SynchronizationStatusScreen.tsx) mark `sync_outbox` items `'synced'` locally without network transport.
- **Recommendation (GSD Phase 4):** Build `syncEngine.ts` using `@react-native-community/netinfo` + Firebase Firestore batched writes reading `sync_outbox WHERE sync_status = 'pending'`, incrementing `attempts` / `last_error` on failure, and enforcing school-scoped Firestore Security Rules.

### [High] SQLCipher Verification Beyond Expo Go
- **Finding:** [app.json](file:///k:/Coding%20Projects/sakhihcare/mobile/app.json#L26-L30) enables `useSQLCipher: true`, and [database.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/db/database.ts#L35-L40) wraps `PRAGMA key` in a silent `try/catch`. Expo Go ships standard SQLite, meaning `PRAGMA key` does not actually encrypt the file on disk during Expo Go testing.
- **Recommendation:** Switch pilot/staging testing to an **EAS Development Build** (`npx expo prebuild` / `eas build --profile development --platform android`) and assert `PRAGMA cipher_version;` in non-Expo-Go builds so encrypted storage is verified on device.

---

## 2. Feature & Clinical Workflow Suggestions

### [High] Extend `EN` / `HI` / `MR` Localization to All Clinical & Student Screens
- **Finding:** Only the 12 entry/auth/pre-info screens import `useTranslation()`. All core clinical, student tracker, teacher, healthcare, admin, and PDF report screens currently render hardcoded English strings.
- **Recommendation:** Extract UI copy from `StudentDashboardScreen`, `RecordPeriodScreen`, `SymptomTrackerScreen`, `TeacherDashboardScreen`, `HealthReportsScreen`, `ReportPreviewScreen`, and `reportPdfTemplate.ts` into [en.json](file:///k:/Coding%20Projects/sakhihcare/mobile/src/i18n/en.json), `hi.json`, and `mr.json`. Remember `reportPdfTemplate.ts` already uses `'Noto Sans Devanagari'` in CSS, so localized Hindi/Marathi PDFs will render cleanly.

### [High] Dynamic Risk-Specific Recommendations & On-Device ML Model Integration
- **Finding:**
  - [useClinicalStore.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/store/useClinicalStore.ts#L105-L198) (`evaluateLocalRisk`) runs deterministic scoring + red-flag safety overrides, while the trained **Random Forest** classifier from the project report (`ML-01`) is not yet connected.
  - [RecommendationsScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/clinical/RecommendationsScreen.tsx#L12-L33) renders the exact same 5 static `RECOMMENDATION_CARDS` regardless of `riskLevel` or reported triggers (`teaAfterMeals`, `padEvery2Hrs`, `missed90Days`).
- **Recommendation (GSD Phase 3 `ML-02` / `REC-01`):**
  1. Keep the deterministic severe red-flag override as a **mandatory clinical safety floor** (never let ML downgrade `Hb < 8.0` or severe HMB flooding), and layer the exported JSON/TFLite/ONNX Random Forest decision tree on top.
  2. Filter and prioritize `RecommendationsScreen` cards dynamically by `riskLevel` + specific triggers (e.g., highlight *"Wait 1 hour before tea/coffee"* only when `teaAfterMeals` is true, and *"Urgent PHC Referral"* for High risk).

### [Medium] Eliminate Synthetic Dashboard Offsets & Static Analytics
- **Finding:**
  - [TeacherDashboardScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/teacher/TeacherDashboardScreen.tsx#L31-L55) computes counts with magic demo offsets (`126 + extraStudents`, `59 + lowCount`, etc.) and hardcodes `'Good morning, Priya Deshmukh'`.
  - [HealthAnalyticsScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/healthcare/HealthAnalyticsScreen.tsx#L11-L16) renders hardcoded `CLASS_BREAKDOWN` and `62.2% / 24.5% / 13.3%` percentages instead of grouping real `students` by `classSection`.
- **Recommendation:** Compute all KPI tiles, class breakdowns, and risk percentages purely from `students` and `followUps` in SQLite, and display `activeUser?.identifier` instead of static fallback names.

### [Medium] High-Value Feature Additions for Rural Adolescent Usability
1. **3-Month Cycle & Hemoglobin Trend View:** Plot the last 3–6 rows of `period_logs` (`duration_days`, `flow`) and `student_screening_history` (`hemoglobin`, `risk_level`) on `MyRiskAssessmentScreen` and `StudentHealthRecordScreen` so teachers and ANMs see improvement or worsening over time.
2. **PHC Referral Outcome & IFA Tablet Adherence Tracking:** Add a simple outcome status inside `FollowUpManagementScreen` (`PHC Visited`, `Lab Hb Confirmed`, `IFA Course Started`) to close the loop between screening and treatment.
3. **Consent & Audio-Assist Mode (Accessibility):** Optional short offline voice clips (`expo-av` / `expo-speech`) in Marathi/Hindi reading key screening questions and care recommendations aloud for students or parents with lower literacy.

---

## 3. Code Quality & Reliability Suggestions

### [Medium] Fix Hardcoded `'07 Dec 2026'` Dates in Store & Seed Data
- **Finding:** [useClinicalStore.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/store/useClinicalStore.ts#L506) (`saveWizardStudent`) and lines `662` / `668` (`generateReportForStudent`) hardcode `screenedOn: '07 Dec 2026'` and `createdAt: '07 Dec 2026'`.
- **Recommendation:** Replace with `formatReadableDate(todayIsoDate())` from [cycleHelpers.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/utils/cycleHelpers.ts#L18-L38) so new screenings and PDF reports reflect the actual device date.

### [Medium] Surface Background SQLite Persistence Failures & Hydration Status
- **Finding:** `persistInBackground` in [useClinicalStore.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/store/useClinicalStore.ts#L200-L204) silently ignores errors (`catch(() => undefined)`), and [SplashScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/SplashScreen.tsx#L50) calls `void hydrateFromDb()` without awaiting completion before navigation.
- **Recommendation:** Track `lastPersistenceError` in `useClinicalStore` (shown via an offline storage warning banner if a write fails) and `await` both `hydrateLanguage()` and `hydrateFromDb()` inside `SplashScreen` before resetting navigation.

### [Low] Split `useClinicalStore.ts` (784 lines) & Standardize Risk Inputs
- **Finding:** [useClinicalStore.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/store/useClinicalStore.ts) has grown to 784 lines managing 6 separate domains (students, tracker logs, follow-ups, reports, outbox sync, Know More chat, admin users).
- **Recommendation:** Extract `evaluateLocalRisk` into `mobile/src/utils/riskEngine.ts` (shared cleanly between Teacher wizard, Student tracker, and future Random Forest inference) and separate Know More / Admin actions into smaller store slices or dedicated modules.

### [Low] Clean Up Stray Root Asset Duplicates & Unused Test Warning
- **Finding:** Listing `mobile/` root showed duplicate icon/logo files at `mobile/` root (`icon.png`, `logo.svg`, `splash-icon.png`, etc.) alongside `mobile/assets/`. Also Jest tests (`StudentFlowUI.test.tsx`, `ReportPdf.test.tsx`) emit `react-i18next: NO_I18NEXT_INSTANCE` console warnings when rendering components with `OfflineTopBar` outside `App.tsx`.
- **Recommendation:** Remove unused asset duplicates if `app.json` points exclusively to `./assets/...`, and import `../src/i18n` inside [jest.setup.js](file:///k:/Coding%20Projects/sakhihcare/mobile/jest.setup.js) so test output stays clean.

---

## Suggested GSD Execution Order Next

1. **Immediate Cleanup & Accuracy (`03-02` Quick Plan):**
   - Replace hardcoded `'07 Dec 2026'` dates in `useClinicalStore.ts` with `formatReadableDate(todayIsoDate())`.
   - Remove magic dashboard offsets in `TeacherDashboardScreen` and `HealthAnalyticsScreen`.
   - Import `./src/i18n` in `jest.setup.js` and verify `ReportPreview` live on Expo Go.
2. **Finish Phase 3 (`ML-01..02` & `REC-01`):**
   - Connect exported Random Forest model behind `riskEngine.ts` with mandatory clinical red-flag safety floor + trigger-personalized recommendations.
3. **Phase 4 (`SYNC-01..02`, Real Auth & Dev Build):**
   - Merge `feature/offline-rag`, wire Firebase Auth + Firestore outbox sync, enforce Teacher-created Student PINs, and move from Expo Go to an EAS Development Build to verify SQLCipher (`PRAGMA cipher_version`).
