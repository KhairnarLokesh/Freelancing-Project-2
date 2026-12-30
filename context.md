# Project Overview

**SakhiCare** is an offline-first, role-based mobile application built with React Native (Expo) and TypeScript, designed for menstrual health tracking, preliminary anemia risk screening, and school-based clinical follow-up. It serves four primary user roles—**Student**, **Teacher**, **Healthcare Worker**, and **Administrator**—with local encrypted SQLite persistence, deterministic offline risk evaluation, multilingual support (English, Hindi, Marathi), PDF report generation, and two-way outbox synchronization with Firebase Auth and Cloud Firestore.

---

# Project Objectives

Based on the repository implementation and planning artifacts:
- Enable **offline-first** menstrual health and anemia risk screening in school environments with intermittent or no internet connectivity.
- Provide **role-specific workflows** for Students (self-tracking, pre-info onboarding, symptom logging), Teachers (4-step student intake wizard, student provisioning, menstrual tracking), Healthcare Workers (high-risk case triage, analytics, follow-ups), and Administrators (user approval gate, school/class assignment).
- Maintain **data privacy and security** via SQLCipher-encrypted local SQLite storage, Expo SecureStore key management, and Firestore security rules enforcing school-scoped access and admin approval gates.
- Support **multilingual accessibility** in English (`en`), Hindi (`hi`), and Marathi (`mr`).
- Generate **offline structured PDF health reports** using `expo-print` and `expo-sharing`.

---

# Technology Stack

| Layer | Technology / Library | Version / Notes |
| --- | --- | --- |
| **Language** | TypeScript | `~6.0.3` (`strict: true`) |
| **Mobile Framework** | React Native + Expo | `react-native@0.88.1`, `expo@~58.1.1`, `react@19.3.0` |
| **Navigation** | React Navigation | `@react-navigation/native@^7.5.3`, `@react-navigation/native-stack@^7.21.2`, `@react-navigation/bottom-tabs@^7.22.1` |
| **State Management** | Zustand | `^5.1.0` |
| **Local Database** | Expo SQLite (SQLCipher) | `expo-sqlite@~58.0.18` (`useSQLCipher: true` in `mobile/app.json`) |
| **Secure Storage & Crypto** | Expo SecureStore & Crypto | `expo-secure-store@~58.0.3`, `expo-crypto@~58.0.9` |
| **Backend / Cloud** | Firebase (Auth + Cloud Firestore) | `firebase@^13.4.0` |
| **Network Detection** | NetInfo | `@react-native-community/netinfo@12.0.1` |
| **Internationalization** | i18next + react-i18next | `i18next@^27.2.11`, `react-i18next@^18.0.3` |
| **PDF & Sharing** | Expo Print + Expo Sharing | `expo-print@~58.0.9`, `expo-sharing@~58.0.24` |
| **UI Icons & SVG** | Lucide React Native + React Native SVG | `lucide-react-native@^1.88.0`, `react-native-svg@15.16.0` |
| **Testing** | Jest + jest-expo + React Native Testing Library | `jest@~30.5.2`, `jest-expo@~58.0.16`, `@testing-library/react-native@^14.1.1` |
| **AI / ML** | Deterministic Rule-Based Engine | No external LLM/ML framework; `evaluateLocalRisk` in `useClinicalStore.ts` and FAQ matching in `KnowMoreAssistantScreen` |

---

# Repository Structure

```text
Freelancing-Project-2/
├── firestore.rules                 # Cloud Firestore security rules (RBAC, school-scoping, approval gate)
├── README.md                       # Placeholder README
├── docs/                           # Architecture & screen documentation + reference assets
│   ├── APP_SCREENS_AND_PRE_INFO.md
│   ├── TECH_STACK.md
│   └── assets/
├── .planning/                      # Project planning, specs, and phase summaries
└── mobile/                         # Main Expo / React Native application
    ├── App.tsx                     # Root component: network listener + SafeAreaProvider + RootNavigator
    ├── index.ts                    # Expo entry point (registerRootComponent)
    ├── app.json                    # Expo config (SQLCipher plugin, SecureStore, Android/iOS settings)
    ├── package.json                # Dependencies and npm scripts
    ├── tsconfig.json               # TypeScript strict config
    ├── jest.setup.js               # Jest test environment setup
    ├── __tests__/                  # Unit and integration test suites (7 test files)
    └── src/
        ├── components/             # Reusable UI components (14 files)
        ├── db/                     # SQLite database, schema migrations, encryption key, seed types
        │   └── repositories/       # Data access layer (7 repository modules)
        ├── i18n/                   # i18next config and en/hi/mr JSON translations
        ├── navigation/             # RootNavigator (Stack) and RoleTabNavigators (Bottom Tabs)
        ├── screens/                # 30+ screens organized by role & domain
        │   ├── admin/              # AdminDashboardScreen, UserManagementScreen
        │   ├── clinical/           # Risk assessment, follow-ups, reports, settings, sync, assistant
        │   ├── healthcare/         # HealthcareDashboard, HighRiskStudents, HealthAnalytics
        │   ├── preinfo/            # 4-step student menstrual baseline onboarding
        │   ├── student/            # StudentDashboard, RecordPeriod, SymptomTracker, MyRiskAssessment
        │   └── teacher/            # TeacherDashboard, ManageStudents, 4-step AddStudent wizard, etc.
        ├── services/               # firebase.ts, authService.ts, syncService.ts
        ├── store/                  # Zustand stores (useAppStore, useClinicalStore, usePreInfoStore)
        ├── theme/                  # Design tokens (mobile/src/theme/tokens.ts)
        ├── types/                  # Navigation & domain types (mobile/src/types/navigation.ts)
        └── utils/                  # authIdentifiers.ts, cycleHelpers.ts, reportPdfTemplate.ts
```

---

# System Architecture

SakhiCare follows an **Offline-First Layered Mobile Architecture**:
1. **Presentation Layer (`src/screens/`, `src/components/`, `src/navigation/`)**: React Native screens styled with `theme/tokens.ts` and localized via `react-i18next`.
2. **State Management Layer (`src/store/`)**: Zustand stores (`useAppStore`, `useClinicalStore`, `usePreInfoStore`) coordinate UI state, form drafts, and trigger repository/service operations.
3. **Service Layer (`src/services/`)**: Handles Firebase initialization (`firebase.ts`), online/offline authentication & student provisioning (`authService.ts`), and two-way outbox synchronization (`syncService.ts`).
4. **Data Access & Persistence Layer (`src/db/`)**: Repository modules (`clinicalRepo.ts`, `studentTrackerRepo.ts`, `menstrualRepo.ts`, `localAccountsRepo.ts`, `sessionRepo.ts`, `settingsRepo.ts`, `outboxHelper.ts`) read/write to an encrypted SQLite database (`sakhicare_encrypted.db`). Every local mutation enqueues a record in `sync_outbox` and `audit_logs`.
5. **Cloud Backend (`Firebase`)**: Firebase Authentication for identity and Cloud Firestore (`users/{uid}` and `schools/{schoolId}/*`) for multi-device synchronization, governed by `firestore.rules`.

```mermaid
flowchart TB
    subgraph MobileApp["SakhiCare Mobile App (Expo / React Native)"]
        UI["Screens & Components"]
        Nav["RootNavigator & RoleTabNavigators"]
        Store["Zustand Stores\n(useAppStore, useClinicalStore, usePreInfoStore)"]
        Services["Services\n(authService, syncService, firebase)"]
        Repos["SQLite Repositories\n(clinicalRepo, studentTrackerRepo, sessionRepo, etc.)"]
        DB[("Encrypted SQLite\n(SQLCipher + SecureStore Key)")]
    end

    subgraph Cloud["Firebase Cloud"]
        Auth["Firebase Auth"]
        Firestore[("Cloud Firestore\nusers/{uid} & schools/{schoolId}/*")]
    end

    UI --> Nav
    UI --> Store
    Store --> Repos
    Store --> Services
    Services --> Repos
    Repos --> DB
    Services <-->|"Online Sync / Auth"| Auth
    Services <-->|"Outbox Push & Delta Pull"| Firestore
```

---

# Application Entry Points

- **`mobile/index.ts`**: Calls `registerRootComponent(App)` from `expo`.
- **`mobile/App.tsx`**: Initializes `i18n`, subscribes to `syncService.subscribeToNetworkChanges` to update `useAppStore.isOffline` and trigger `syncOutboxWithFirestore()` + `hydrateFromDb()` when connectivity returns, and renders `SafeAreaProvider`, `StatusBar`, and `RootNavigator`.
- **`mobile/src/navigation/RootNavigator.tsx`**: Defines the `NavigationContainer` and `NativeStackNavigator` starting at `initialRouteName="Splash"`.

---

# Application Startup Flow

```mermaid
flowchart TD
    Start["App Launch (index.ts -> App.tsx)"] --> NetSub["Subscribe to NetInfo\n(syncService.subscribeToNetworkChanges)"]
    NetSub --> Splash["SplashScreen"]
    Splash --> Hydrate["useAppStore.hydrateLanguage()\n& initDatabase()"]
    Hydrate --> CheckSession{"Active Session\nin user_session?"}
    CheckSession -->|"No"| Lang["LanguageSelectionScreen"]
    Lang --> Welcome["WelcomeScreen"]
    CheckSession -->|"Yes & status == pending"| Pending["PendingApprovalScreen"]
    CheckSession -->|"Yes & status == active"| RouteRole["Route by Role\n(TeacherTabs / StudentTabs / HealthcareTabs / AdminTabs)"]
```

---

# Authentication and Authorization

Authentication is implemented in `mobile/src/services/authService.ts` and supports both **online Firebase Auth** and **offline cached login**:
- **Online Login**: Staff roles (`teacher`, `healthcare_worker`, `admin`) authenticate via `signInWithEmailAndPassword` using email. Students can log in using a unique student username (converted to synthetic email via `studentUsernameToEmail`) or normalized phone number. Profile and approval status are fetched from Firestore `users/{uid}` and cached locally in `local_accounts` and `user_session`.
- **Offline Login**: When `isOffline` is true, `authService.loginUser` queries `localAccountsRepo.findByLoginInput` (and falls back to `sessionRepo.getActiveSession`), verifying the 4-digit PIN/password against `offline_pin_hash` (salted SHA-256 via `expo-crypto`).
- **Role Enforcement**: `expectedRole` is checked against the account's `role`; mismatches return a descriptive error.
- **Admin Approval Gate**: Self-registered `teacher` and `healthcare_worker` accounts start with `status: 'pending'` in Firestore (`firestore.rules` enforces this on `create`). Cloud sync (`syncService.syncOutboxWithFirestore`) and staff dashboards are gated until an Admin updates `status` to `'active'`.
- **Student Provisioning**: Teachers can provision student accounts offline or online (`getProvisionerInstances` creates a secondary Firebase app `StudentProvisioner` so the teacher's own auth session is not disrupted).
- **Logout**: `useAppStore.logoutUser()` clears `activeUser` in memory and calls `sessionRepo.clearSession()`.

```mermaid
flowchart TD
    Login["LoginScreen (identifier, password, expectedRole)"] --> CheckNet{"isOffline?"}
    CheckNet -->|"Yes"| LocalLookup["localAccountsRepo.findByLoginInput()"]
    LocalLookup --> VerifyPin["Verify salted SHA-256 PIN hash"]
    VerifyPin --> CheckStatus{"status == blocked?"}
    CheckStatus -->|"Yes"| Deny["Show suspended error"]
    CheckStatus -->|"No"| SaveSess["sessionRepo.saveSession()"]
    CheckNet -->|"No"| FBAuth["Firebase signInWithEmailAndPassword()"]
    FBAuth --> FetchDoc["Fetch Firestore users/{uid}"]
    FetchDoc --> CacheLocal["Cache in local_accounts & user_session"]
    SaveSess --> Route["Route to Role Tabs or PendingApproval"]
    CacheLocal --> Route
```

---

# User Roles and Permissions

Defined in `mobile/src/types/navigation.ts` (`UserRole`) and enforced in `firestore.rules`:
1. **`student`**: Self-registers or is provisioned by a teacher (`status: 'active'`). Can view own risk assessment, record periods, log symptoms, view tips, and view reports.
2. **`teacher`**: Self-registers (`status: 'pending'` until Admin approval). Manages students in assigned school/classes, runs 4-step student intake wizard, tracks menstrual records, generates reports, and schedules follow-ups.
3. **`healthcare_worker`**: Self-registers (`status: 'pending'` until Admin approval). Views high-risk student cases across assigned schools, health analytics, AI risk assessments, recommendations, and follow-ups.
4. **`admin`**: Approves/blocks `teacher` and `healthcare_worker` accounts, assigns `schoolId`, `assignedClasses`, and `assignedSchools`, and views system reports.

---

# Dashboard Architecture

Each role lands on a dedicated Bottom Tab Navigator defined in `mobile/src/navigation/RoleTabNavigators.tsx`:
- **`TeacherTabs`**: `TeacherHome` (`TeacherDashboardScreen`), `TeacherStudents` (`ManageStudentsScreen`), `TeacherReports` (`HealthReportsScreen`), `TeacherSettings` (`SettingsScreen`).
- **`StudentTabs`**: `StudentHome` (`StudentDashboardScreen`), `StudentRisk` (`MyRiskAssessmentScreen`), `StudentTips` (`KnowMoreAssistantScreen`), `StudentReports` (`HealthReportsScreen`).
- **`HealthcareTabs`**: `HealthcareHome` (`HealthcareDashboardScreen`), `HealthcareCases` (`HighRiskStudentsScreen`), `HealthcareAnalytics` (`HealthAnalyticsScreen`), `HealthcareSettings` (`SettingsScreen`).
- **`AdminTabs`**: `AdminHome` (`AdminDashboardScreen`), `AdminUsers` (`UserManagementScreen`), `AdminReports` (`HealthReportsScreen`), `AdminSettings` (`SettingsScreen`).

---

# Complete Application Workflow

1. **Onboarding & Entry**: `Splash` -> `LanguageSelection` -> `Welcome` -> `LoginRoleSelection` / `RoleSelection`.
2. **Registration**:
   - Teacher / Healthcare Worker -> `TeacherRegistration` / `HealthcareRegistration` -> `PendingApproval`.
   - Student -> `StudentRegistration` -> 4-step Pre-Info Onboarding (`PeriodDurationScreen` -> `CycleLengthScreen` -> `LastPeriodDateScreen` -> `PreInfoCompleteScreen`) -> `StudentTabs`.
3. **Teacher Student Intake Wizard**: `AddStudentInfo` -> `AddStudentMenstrual` -> `AddStudentHealth` -> `AddStudentNutrition` -> saves student, menstrual baseline, and screening to SQLite + enqueues `sync_outbox`.
4. **Student Self-Tracking**: `StudentDashboardScreen` -> `RecordPeriodScreen` or `SymptomTrackerScreen` -> persists to `period_logs` / `symptom_logs` and recalculates cycle predictions (`cycleHelpers.ts`).
5. **Clinical Review & Reporting**: `AIRiskAssessmentScreen` -> `RecommendationsScreen` / `FollowUpManagementScreen` -> `HealthReportsScreen` -> `ReportPreviewScreen` (PDF export via `expo-print` & `expo-sharing`).

```mermaid
flowchart LR
    T1["AddStudentInfo"] --> T2["AddStudentMenstrual"]
    T2 --> T3["AddStudentHealth"]
    T3 --> T4["AddStudentNutrition"]
    T4 --> Save["Save to SQLite + Enqueue sync_outbox"]
    Save --> Risk["evaluateLocalRisk()"]
    Risk -->|"High/Medium"| FU["FollowUpManagementScreen"]
    Risk --> Report["HealthReportsScreen -> ReportPreviewScreen (PDF)"]
```

---

# Frontend Architecture

- **Theme & Design System**: `mobile/src/theme/tokens.ts` defines colors (berry primary `#B02967`, surfaces, semantic risk colors), spacing, typography, and radii.
- **Reusable Components (`mobile/src/components/`)**: `BerryHeaderLayout`, `ChipSelector`, `FormInput`, `OfflineTopBar`, `PreInfoHeader`, `PrimaryButton`, `RadioRow`, `RiskBadge`, `SakhiLogo`, `SelectionCard`, `StatTile`, `StepDots`, `StepperCard`.
- **Localization**: `mobile/src/i18n/index.ts` loads `en.json`, `hi.json`, and `mr.json`. Language preference is persisted in SQLite `app_settings`.

---

# Backend Architecture

SakhiCare uses **Firebase** as its serverless backend (no custom Node/Express backend server):
- **Firebase Authentication**: Email/password auth for staff and synthetic-email auth for students.
- **Cloud Firestore**: Document store structured under `users/{uid}` and `schools/{schoolId}/{collection}/{docId}`.
- **Security Rules (`firestore.rules`)**: Enforces `isSignedIn()`, `isActiveUser()`, `isAdmin()`, and `canAccessSchool(schoolId)`. `screenings` and `menstrual_baselines` are append-only (`allow update, delete: if false`).

---

# Database Schema

Local persistence uses **SQLite** (`sakhicare_encrypted.db`) with **5 schema versions** (`LATEST_SCHEMA_VERSION = 5` in `mobile/src/db/schema.ts`):
- `app_settings`: Key-value store (`language_code`, `onboarding_completed`, `last_pull_iso_at`).
- `user_session`: Active logged-in user session and `offline_pin_hash`.
- `local_accounts` (v5): Cached credentials for offline multi-user login.
- `students`: Student demographics, `school_name`, `guardian_contact`, `sync_status`.
- `menstrual_baselines`: Menarche status, period duration, cycle length, LMP date, flow, symptoms.
- `screenings`: Reported symptoms, hemoglobin, dietary habit, iron intake, `risk_level`, `contributing_factors_json`.
- `period_logs` (v2): Student-logged period start date, duration, flow, red-flag indicators (`pad_every_2hrs`, `large_clots`, `sudden_flooding`, `missed_90_days`).
- `symptom_logs` (v2): Daily symptom logs, cramps severity, iron-rich food, tea after meals, `doctor_suggestion`.
- `followups`: Follow-up tasks, due dates, status, and notes.
- `health_reports`: Generated report metadata and summary text.
- `managed_users`: Admin-managed user list.
- `sync_outbox`: Pending mutations (`entity_type`, `entity_id`, `operation`, `payload_json`, `attempts`, `last_error`).
- `audit_logs`: Local audit trail of all clinical and sync actions.

```mermaid
erDiagram
    students ||--o{ menstrual_baselines : "has"
    students ||--o{ screenings : "has"
    students ||--o{ period_logs : "logs"
    students ||--o{ symptom_logs : "logs"
    students ||--o{ followups : "assigned"
    students ||--o{ health_reports : "referenced_in"
```

---

# API Documentation

There are **no REST/GraphQL endpoints**. All cloud communication occurs via the Firebase SDK:
- **Firebase Auth**: `signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `signOut`.
- **Cloud Firestore**:
  - `users/{uid}` (read/create/update)
  - `schools/{schoolId}/students/{studentUuid}` (read/create/update)
  - `schools/{schoolId}/menstrual_baselines/{baselineId}` (read/create)
  - `schools/{schoolId}/screenings/{screeningUuid}` (read/create)
  - `schools/{schoolId}/followups/{followupUuid}` (read/create/update)
  - `schools/{schoolId}/reports/{reportId}` (read/create)

---

# Core Business Logic

- **Anemia Risk Evaluation (`evaluateLocalRisk` in `mobile/src/store/useClinicalStore.ts`)**: Deterministic offline evaluator using hemoglobin (when provided—never imputed), menstrual flow, irregular periods, reported symptoms, and iron intake to classify `Low`, `Medium`, or `High` risk with contributing factors.
- **Cycle Prediction (`predictNextPeriod` in `mobile/src/utils/cycleHelpers.ts`)**: Computes cycle day, days until next period, and status (`predicted`, `due_today`, `overdue`, `unknown_lmp`, `pre_menarche`).
- **PDF Report Generation (`mobile/src/utils/reportPdfTemplate.ts`)**: Builds HTML templates with optional PII redaction for `expo-print`.

---

# State Management

Three Zustand stores in `mobile/src/store/`:
1. `useAppStore`: `language`, `languageHydrated`, `dbReady`, `isOffline`, `selectedRegisterRole`, `activeUser`.
2. `usePreInfoStore`: 4-step student pre-info onboarding draft and `commitToSqlite()`.
3. `useClinicalStore`: Students, screenings, follow-ups, reports, managed users, 4-step `StudentWizardDraft`, and `hydrateFromDb()`.

---

# Routing and Navigation

- **Important Note**: `mobile/AGENTS.md` mentions Expo Router (`src/app/`), but the actual implementation uses **React Navigation** (`RootNavigator.tsx` + `RoleTabNavigators.tsx`) with typed `RootStackParamList` in `mobile/src/types/navigation.ts`.

---

# External Integrations

- **Firebase Auth & Cloud Firestore** (`mobile/src/services/firebase.ts`).
- **NetInfo** (`@react-native-community/netinfo`) for real-time connectivity detection.

---

# AI and Machine Learning Modules

- **No external LLM or ML runtime** is integrated.
- `AIRiskAssessmentScreen` and `evaluateLocalRisk` use deterministic clinical rules.
- `KnowMoreAssistantScreen` uses local FAQ matching (`FAQ_ANSWERS` in `seedData.ts`).

---

# Offline Functionality and Synchronization

- **Local Storage**: Encrypted SQLite (`SQLCipher` via `expo-sqlite`) with a 256-bit key stored in `expo-secure-store`.
- **Outbox Pattern (`outboxHelper.ts` + `syncService.ts`)**: Every local write inserts into `sync_outbox` (`sync_status = 'pending'`). When online and `session.status === 'active'`, `syncOutboxWithFirestore()` pushes pending rows to Firestore and pulls remote updates where `updatedAt > last_pull_iso_at`.

```mermaid
sequenceDiagram
    participant UI as Screen / Store
    participant Repo as SQLite Repository
    participant DB as Encrypted SQLite
    participant Sync as syncService
    participant FS as Cloud Firestore

    UI->>Repo: Save Student / Screening
    Repo->>DB: INSERT/UPDATE + INSERT sync_outbox (pending)
    Note over Sync,FS: When NetInfo is online & user status == active
    Sync->>DB: Query pending sync_outbox rows
    Sync->>FS: setDoc() to schools/{schoolId}/{collection}
    FS-->>Sync: Success
    Sync->>DB: Mark outbox row synced
    Sync->>FS: getDocs() where updatedAt > last_pull_iso_at
    Sync->>DB: Merge remote records
```

---

# Security Architecture

- **At-Rest Encryption**: SQLCipher (`PRAGMA key`) with 256-bit key in Android Keystore / iOS Keychain (`expo-secure-store`).
- **Offline PIN Hashing**: Salted SHA-256 via `expo-crypto` (`hashOfflinePin` in `cryptoKey.ts`).
- **Cloud Access Control**: `firestore.rules` enforces authentication, `active` user status, role checks, and `schoolId` scoping.
- **Note on Firebase Config**: `mobile/src/services/firebase.ts` reads `EXPO_PUBLIC_FIREBASE_*` environment variables with hardcoded fallback values for the `sakhicare-a5f11` Firebase project.

---

# Error Handling and Logging

- Local operations log to the `audit_logs` SQLite table via `enqueueSyncAndAudit`.
- `syncService.syncOutboxWithFirestore` catches per-row Firestore errors, increments `attempts`, and records `last_error` in `sync_outbox`.
- `authService.ts` maps Firebase Auth error codes (`auth/invalid-credential`, `auth/network-request-failed`, etc.) to user-friendly messages.

---

# Testing Strategy

Tests are located in `mobile/__tests__/` using Jest (`jest-expo`) and `@testing-library/react-native`:
- `EntryFlow.test.tsx`
- `FirebaseSync.test.ts`
- `ReportPdf.test.tsx`
- `RoleLoginProvisioning.test.tsx`
- `SqlitePersistence.test.ts`
- `StudentFlowUI.test.tsx`
- `StudentTracker.test.ts`

---

# Build and Deployment

- Configured via `mobile/app.json` (Expo SDK 58, Android package `com.sakhicare.app`, `expo-sqlite` with `useSQLCipher: true`, `expo-secure-store`, `expo-sharing`).
- No CI/CD workflow files (e.g., `.github/workflows`) were found in the repository.

---

# Environment Configuration

`mobile/src/services/firebase.ts` supports:
- `EXPO_PUBLIC_FIREBASE_API_KEY`
- `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
- `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `EXPO_PUBLIC_FIREBASE_APP_ID`
- `EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID`

---

# Installation and Local Setup

```powershell
cd mobile
npm install
npx expo start
```

---

# Commands and Scripts

From `mobile/package.json`:
- `npm start` (`expo start`)
- `npm run android` (`expo start --android`)
- `npm run ios` (`expo start --ios`)
- `npm run web` (`expo start --web`)
- `npm test` (`jest`)
- `npm run typecheck` (`tsc --noEmit`)

---

# Existing Features

- Multilingual UI (`en`, `hi`, `mr`) with persistent language selection.
- Role-based authentication & offline PIN login (`student`, `teacher`, `healthcare_worker`, `admin`).
- Student 4-step menstrual baseline onboarding (`PeriodDuration`, `CycleLength`, `LastPeriodDate`, `PreInfoComplete`).
- Teacher 4-step student intake wizard & student account provisioning.
- Student period & symptom tracking with cycle prediction.
- Deterministic offline anemia risk assessment (`evaluateLocalRisk`).
- Encrypted SQLite persistence + two-way Firestore outbox sync.
- Offline PDF report generation & sharing.

---

# Partially Implemented Features

- **KnowMoreAssistantScreen**: Uses static local `FAQ_ANSWERS` rather than an interactive AI/LLM backend.

---

# Missing Features

- Password reset / recovery flow (`sendPasswordResetEmail` is not implemented in `authService.ts`).
- Automated CI/CD pipelines (`.github/workflows` not present).

---

# Known Issues and Technical Debt

- `mobile/AGENTS.md` instructs using Expo Router (`src/app/`), whereas the codebase uses React Navigation (`RootNavigator.tsx`).
- `README.md` at the repository root contains placeholder text.
- `firebase.ts` contains hardcoded fallback Firebase web config values instead of requiring `.env` configuration.

---

# Development Guidelines & Coding Conventions

- Strict TypeScript (`"strict": true` in `mobile/tsconfig.json`).
- All local database writes that require cloud sync must use `enqueueSyncAndAudit` (`outboxHelper.ts`).
- Never use `undefined` in Firestore `setDoc()` payloads—use `stripUndefined()` from `firebase.ts`.

---

# Important Files and Their Responsibilities

- [App.tsx](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/mobile/App.tsx): App root, network listener, navigation host.
- [RootNavigator.tsx](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/mobile/src/navigation/RootNavigator.tsx): Stack navigator for all 30+ screens.
- [authService.ts](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/mobile/src/services/authService.ts): Online/offline auth & student provisioning.
- [syncService.ts](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/mobile/src/services/syncService.ts): Two-way SQLite-to-Firestore outbox sync.
- [schema.ts](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/mobile/src/db/schema.ts): SQLite schema & v1–v5 migrations.
- [useClinicalStore.ts](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/mobile/src/store/useClinicalStore.ts): Clinical state & `evaluateLocalRisk`.
- [firestore.rules](file:///g:/Coding%20Projects/GitHub%20Desktop/Freelancing-Project-2/firestore.rules): Firestore RBAC & school-scoped security rules.

---

# Future Development Recommendations

1. Implement a password reset / PIN recovery flow in `authService.ts` and `LoginScreen.tsx`.
2. Update `mobile/AGENTS.md` to reflect React Navigation instead of Expo Router.
3. Add CI/CD workflows (e.g., GitHub Actions) for `tsc --noEmit` and `jest`.
4. Replace placeholder `README.md` with project setup instructions.
