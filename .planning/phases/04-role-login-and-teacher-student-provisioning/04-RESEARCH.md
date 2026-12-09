# Phase 4 Research: Role-First Login, Teacher-Only Student Registration & Hybrid Offline/Online Auth

**Date:** 2026-12-09  
**Branch Context:** `main` (`8503515` / `a4f7d2d`)  
**Goal:** Eliminate the `auth/invalid-email` bug for students, align with the SakhiCare SRS (*Teacher registers students; students do not self-register publicly*), inherit Teacher's school/college automatically, and introduce a dedicated **Login Role Selector** screen (`Student` / `Teacher` / `Healthcare Worker` / `Admin`) before credential entry.

---

## 1. Current State Audit (Why Students Fail to Log In Today)

| File / Module | Current Behavior | Problem |
| :--- | :--- | :--- |
| [WelcomeScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/WelcomeScreen.tsx#L46-L51) | `Login` navigates directly to `Login` (`rootStack`). | One generic screen asks everyone for `Email or mobile` (`keyboardType="email-address"`). |
| [RoleSelectionScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/RoleSelectionScreen.tsx#L20-L24) | Shows `Teacher`, `Healthcare Worker`, and `Student` on public **Register**. | Allows public student self-registration and diverges from Teacher-led student provisioning. |
| [StudentRegistrationScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/StudentRegistrationScreen.tsx#L100-L132) | Collects `Student ID` and `Guardian phone` (no email field). | [authService.registerStudentUser](file:///k:/Coding%20Projects/sakhihcare/mobile/src/services/authService.ts#L362-L366) constructs `${studentId}@student.sakhicare.in` using `studentId`, then saves `fullName` into `user_session.identifier`. |
| [LoginScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/LoginScreen.tsx#L58-L62) + [authService.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/services/authService.ts#L139-L148) | Sends raw `identifier` straight to `signInWithEmailAndPassword(auth, cleanId, password)`. | Entering a phone number (`9021796430`) or username (`ananya1042`) throws Firebase `auth/invalid-email`. |
| [sessionRepo.ts](file:///k:/Coding%20Projects/sakhihcare/mobile/src/db/repositories/sessionRepo.ts#L20-L83) | Single-row `user_session` (`id = 'current_session'`), wiped on `Logout`. | Once any user logs out, offline re-login on a shared/school device fails because credentials aren't retained locally. |
| [AddStudentInfoScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/teacher/AddStudentInfoScreen.tsx#L86-L90) | `school` defaults to hardcoded `'Z.P. High School'` or blank instead of logged-in Teacher's school/college. | Teacher must re-type school/college for every student, risking typos/mismatched `schoolId`. |

---

## 2. Target User Journey (Role-First Login & Teacher Provisioning)

```text
WelcomeScreen
  ├── [Register] ──► RoleSelectionScreen (Teacher | Healthcare Worker ONLY)
  │                    └─ Banner: "Students receive Username & PIN from their Teacher."
  │
  └── [Login]    ──► LoginRoleSelectionScreen ("Who is logging in?")
                       ├── Student           ──► LoginScreen (role = 'student')
                       │                           • Input: Student Username (e.g. `ananya1042`) or Mobile
                       │                           • PIN / Password (6+ chars)
                       │                           • Resolves `<username>@student.sakhicare.in`
                       │                           • First login w/o baseline → StudentPreInfo P1–P4
                       │                           • Returning student → StudentTabs
                       ├── Teacher           ──► LoginScreen (role = 'teacher') — Work Email + Password
                       ├── Healthcare Worker ──► LoginScreen (role = 'healthcare_worker') — Work Email + Password
                       └── Administrator     ──► LoginScreen (role = 'admin') — Admin Email + Password
```

---

## 3. Architecture & Technical Decisions

### Decision 1: Login Role Selection Screen (`LoginRoleSelectionScreen`)
- **Route:** `LoginRoleSelection: undefined`, updating `Login: { role: UserRole }` (with safe default `'teacher'` if navigated without params).
- **UI Benefit:** Matches `RoleSelectionScreen`'s Berry/Blush card design, eliminates keyboard/validation confusion (`email-address` for staff vs `default` for student username/phone), and validates role expectations early (e.g., if a Teacher email is entered under Student login, show: *"This email belongs to a Teacher account—go back and select Teacher."*).

### Decision 2: Student Username Format (`<firstname><studentId>`)
- **Format:** `toStudentUsername(fullName, studentId)`:
  - Extract lowercase ASCII letters from first name (`Ananya Patil` → `ananya`), append sanitized `studentId` (`1042`) → **`ananya1042`**.
  - Deterministic Firebase Auth alias: **`ananya1042@student.sakhicare.in`**.
- **Why this wins over plain name or plain phone:**
  1. Memorable for adolescent girls (`ananya1042` vs `1042` or `pvg-1042`).
  2. Avoids duplicate first-name collisions (`Ananya` x 3 in the same class).
  3. Works independently of shared family phones (two sisters using the same parent phone still get separate logins).
  4. Lowercase + alphanumeric avoids spacing/`+91` typos.
  5. **Mobile Backup Alias:** Saving `phone_normalized` alongside `username` allows logging in with a 10-digit mobile number offline (and online when linked locally), prompting for `ananya1042` only if multiple students share that guardian phone.

### Decision 3: Teacher Auto-Inherits School/College & Provisions Student Credentials
- **Auto-Inheritance:** When Teacher opens `AddStudentInfoScreen`, `resetWizardDraft()` reads `activeUser.schoolId` + Teacher's saved `schoolName` from `user_session` / `app_settings` and prefills `draft.school` (locked or editable display badge showing Teacher's school/college).
- **Credentials Generated on Save (`AddStudentNutritionScreen`):**
  - Auto-generate editable `studentUsername` (`ananya1042`) and a 6-character PIN/password (default e.g. 6-digit numeric PIN or custom input by Teacher; Firebase Auth requires `>= 6` characters!).
  - Display a printable/copyable **"Student Login Card"** modal on `StudentHealthRecordScreen` (`Username: ananya1042` | `PIN: 482910`).
- **Secondary Firebase Auth Provisioning (Without Logging Out the Teacher!):**
  - Using `firebase/app`, spin up a secondary named app (`initializeApp(firebaseConfig, 'StudentProvisioner')` + `getAuth(secondaryApp)`):
    1. Teacher stays logged in on the primary `getFirebaseAuth()` session.
    2. `createUserWithEmailAndPassword(secondaryAuth, `${username}@student.sakhicare.in`, pin)` creates the Student Firebase Auth user.
    3. `setDoc(doc(getFirestore(secondaryApp), 'users', studentUid), { uid, email, fullName, mobile, username, studentId, role: 'student', status: 'active', schoolId, schoolName, classSection, updatedAt })` passes existing [firestore.rules](file:///k:/Coding%20Projects/sakhihcare/firestore.rules#L36-L41) cleanly (`request.auth.uid == uid && role == 'student' && status == 'active'`)!
    4. Immediately `signOut(secondaryAuth)` and delete/dispose temporary session.
  - **When Offline:** Save credentials into SQLite `local_accounts` + enqueue `student_provision` in `sync_outbox`. Student can log in **immediately offline on the Teacher's/school device**, and `syncService` provisions her Firebase Auth user later once online! *(Note: plaintext initial PIN should NOT stay unencrypted in `sync_outbox` long-term; either mark offline-provisioned students for PIN-setup on first online login or use SecureStore-protected temporary provisioning payload cleared right after sync.)*

### Decision 4: Persistent SQLite `local_accounts` Table (`SCHEMA_VERSION = 4`)
Currently `user_session` stores only 1 row and is cleared on Logout. Keep `user_session` for active login state and add:
```sql
CREATE TABLE IF NOT EXISTS local_accounts (
  uid TEXT PRIMARY KEY NOT NULL,
  auth_email TEXT NOT NULL,
  username TEXT,
  phone_normalized TEXT,
  external_id TEXT,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  school_id TEXT,
  school_name TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  offline_pin_hash TEXT,
  student_record_id TEXT,
  updated_at TEXT NOT NULL
);
```
- **Survives Logout** so Teachers, Healthcare Workers, Admins, and Teacher-registered Students can log back in 100% offline using their cached credentials & salted SHA-256 `offline_pin_hash`.
- **Enables Shared-Device Multi-User Switching:** Multiple students and teachers can log in and out offline on the same school tablet without losing cached credentials.

### Decision 5: Security & Privacy Caveats Found During Research
1. **Password Minimum Length:** Firebase Email/Password requires **at least 6 characters** (`auth/weak-password`). Use a **6-digit PIN** (e.g. `482910`) rather than a 4-digit PIN so offline PINs match Firebase Auth directly without rejection.
2. **Firestore Student Isolation Rules ([firestore.rules](file:///k:/Coding%20Projects/sakhihcare/firestore.rules#L58-L62)):** Currently `menstrual_baselines` allows `read, create` if `currentUserDoc().role == 'student'` without checking `studentId == request.auth.uid` or `studentRecordId`. Scoping student reads/writes to her own `studentRecordId` (from `/users/{uid}`) is recommended when wiring Student Firestore sync.
3. **Public Student Self-Registration Deprecation:** Keep `StudentRegistrationScreen` / route only if fallback needed in tests, or remove `'student'` from `RoleSelectionScreen` and update [EntryFlow.test.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/__tests__/EntryFlow.test.tsx) to cover the new **Login Role Selection → Student Login / Teacher Provisioning** flow.

---

## 4. Proposed Execution Waves (Next Implementation Plan)

- **Wave 1 — Auth, SQLite Schema v4 & Username Helpers:**
  - Add `local_accounts` table (`LATEST_SCHEMA_VERSION = 4`), `localAccountsRepo`, `normalizePhone()`, and `toStudentUsername()`.
  - Update `authService.loginUser({ role, identifier, password, isOffline })` + secondary-app `provisionStudentAccount()`.
- **Wave 2 — Role-First Login UI & Public Register Cleanup:**
  - Add `LoginRoleSelectionScreen` (`Student`, `Teacher`, `Healthcare Worker`, `Administrator`).
  - Make `LoginScreen` role-aware (`Student Username / Mobile + 6-digit PIN` vs `Work Email + Password`).
  - Remove `Student` card from public `RoleSelectionScreen` + add localized `EN`/`HI`/`MR` strings.
- **Wave 3 — Teacher Auto-Inherited School & Student Login Slip:**
  - Auto-populate `draft.school` from Teacher's session in `AddStudentInfoScreen`.
  - Generate/preview `username` (`ananya1042`) + 6-digit PIN on Student creation and display "Student Login Slip" on `StudentHealthRecordScreen`.
  - First-login student Pre-Info check (`menstrual_baselines` empty → `StudentPreInfoDuration` else `StudentTabs`).
- **Wave 4 — Tests & Verification:**
  - Update `EntryFlow.test.tsx` and add `RoleLoginProvisioning.test.tsx` testing offline & online Student login via `username` and `phone`, shared-device logout/re-login, and Teacher provisioning without signing out the Teacher.
