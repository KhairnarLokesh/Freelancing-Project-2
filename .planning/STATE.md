# SakhiCare — GSD Project State

**Last Updated:** 2026-12-09T17:02:00+05:30  
**Active Branch:** `feature/student-period-tracker`  
**Current Phase:** `03` — Offline NHM/WHO Structured PDF Reports  
**Phase Status:** `VERIFIED` (`tsc --noEmit` + all 5 Jest suites `18/18` passing)  
**Progress:** Phase 1, Phase 2, and Phase 3 (`03-01-PLAN.md` Offline PDF Reports) implemented & verified on `feature/student-period-tracker`

---

## Active Plan Tracker — Phase 3 (Offline PDF Reports)

| Plan | Wave | Title | Status | Requirements |
| :--- | :---: | :--- | :---: | :--- |
| [03-01-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/03-offline-pdf-reports/03-01-PLAN.md) | 1 | NHM/WHO A4 HTML-to-PDF Template, Interactive `ReportPreviewScreen` & Offline Export | `DONE` | `PDF-01` |

---

## Prior Plan Tracker — Phase 2 (Student Period & Symptom Tracker)

| Plan | Wave | Title | Status | Requirements |
| :--- | :---: | :--- | :---: | :--- |
| [02-01-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/02-student-interactive-period-and-symptom-tracker/02-01-PLAN.md) | 1 | SQLite v2 (`period_logs`, `symptom_logs`), Student Repo & Risk Engine | `DONE` | `DB-01`, `TCHR-02` |
| [02-02-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/02-student-interactive-period-and-symptom-tracker/02-02-PLAN.md) | 2 | Interactive `RecordPeriodScreen` & `SymptomTrackerScreen` | `DONE` | `PRE-01..03`, `STUD-01` |
| [02-03-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/02-student-interactive-period-and-symptom-tracker/02-03-PLAN.md) | 3 | Dynamic `StudentDashboard`, Live Risk History & Persistence | `DONE` | `STUD-01`, `FOUND-03` |

---

## Prior Plan Tracker — Phase 1

| Plan | Wave | Title | Status | Requirements |
| :--- | :---: | :--- | :---: | :--- |
| [01-01-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/01-frontend-foundation-and-pre-info-onboarding/01-01-PLAN.md) | 1 | React Native TS Scaffold, Theme System & EN/HI/MR i18n | `DONE` | `FOUND-01`, `FOUND-02` |
| [01-02-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/01-frontend-foundation-and-pre-info-onboarding/01-02-PLAN.md) | 2 | Local SQLite Schema, Persistence Layer & Zustand Store | `DONE` | `DB-01` |
| [01-03-PLAN.md](file:///k:/Coding%20Projects/sakhihcare/.planning/phases/01-frontend-foundation-and-pre-info-onboarding/01-03-PLAN.md) | 3 | App Entry, Role Auth Shell & 4-Step Pre-Info Screens | `DONE` | `FOUND-03`, `FOUND-04`, `PRE-01..04` |

---

## Locked Architectural Decisions
- **Mobile Frontend:** React Native (TypeScript)
- **Local Store:** SQLite (single source of truth; UUIDv4 keys, `sync_status`, `updated_at`, SQLCipher target)
- **Cloud Sync & Auth:** Firebase Auth + Cloud Firestore (two-way outbox sync scoped by role/school)
- **On-Device AI & PDF:** Local ML tree inference & HTML-to-PDF (`expo-print` / `react-native-html-to-pdf`), never backend-dependent
- **Pre-Info Safeguards:** `*_is_default`, `lmp_unknown`, and `menarche_started` flags preserved in SQLite

## Open Decisions Before Phase 1 Execution (`01-01`) & Phase 3 (`ML-01`)
1. **React Native Toolchain:** Expo (Prebuild / Dev Client) vs. Bare React Native CLI.
2. **Final ML Model (for Phase 3):** `XGBoost` vs. `Random Forest` (and syncing docs `Synopsis.pdf` / `Project_Report_Revised (1).pdf`).

## Next Action
Test `Health Reports` -> `ReportPreviewScreen` -> `Open / Share PDF` & `Print` live on Android via Expo Go (`cd mobile; npx expo start --tunnel ngrok`) and commit Phase 2 + Phase 3 changes on `feature/student-period-tracker`.
