# SakhiCare — GSD Project Roadmap

**Architecture:** React Native (TypeScript) + Local SQLite + Firebase (Auth & Firestore Sync) + On-Device ML & PDF  
**Target:** Offline-first Android application (`EN` / `HI` / `MR`)

---

## Overview

| Phase | Title | Status | Requirements |
| :---: | :--- | :--- | :--- |
| **1** | **Frontend Foundation, App Info & Pre-Info Onboarding** | **Done** | `FOUND-01..04`, `DB-01`, `PRE-01..04` |
| **2** | **Student Interactive Period, Symptom Tracker & SQLite v2** | **Done (Verified)** | `TCHR-01..03`, `STUD-01` |
| **3** | On-Device ML Prediction, Recommendations & Offline PDF (`03-01` DONE) | In Progress (`PDF-01` Verified) | `ML-01..02`, `REC-01`, `PDF-01` |
| **4** | Firebase Two-Way Sync, Healthcare Worker & Student Flows | Pending | `SYNC-01..02`, `HCW-01`, `STUD-01` |
| **5** | `Know More` Assistant (Offline FAQ + Online RAG) & Hardening | Pending | `RAG-01`, `SEC-01` |

---

## Phase 1: Frontend Foundation, App Info & Pre-Info Onboarding
**Mode:** `mvp` (Vertical UI → Local Store → Persistence slice)  
**Goal:** Deliver a runnable React Native TypeScript Android app with theme system, `EN`/`HI`/`MR` localization, Splash/Session/Language/Welcome/Auth shell, encrypted SQLite schema, and the complete 4-screen **Pre-Info Menstrual Baseline** intake flow matching [APP_SCREENS_AND_PRE_INFO.md](file:///k:/Coding%20Projects/sakhihcare/docs/APP_SCREENS_AND_PRE_INFO.md).

**Plans in Phase 1:**
- `01-01-PLAN.md` (Wave 1): React Native TS scaffold, design tokens, `EN`/`HI`/`MR` i18n, navigation shell
- `01-02-PLAN.md` (Wave 2): SQLite database layer (`menstrual_baselines`, `students`, `user_session`, `sync_outbox`) & Zustand onboarding state
- `01-03-PLAN.md` (Wave 3): App Info / Entry screens + 4 Pre-Info screens (`P1–P4`) wired to SQLite + verification tests

---

## Phase 2: Teacher Hub, Student Registry & Health Screening Form
**Goal:** Build the Teacher bottom-tab dashboard, student creation/selection (avoiding duplicates), and guided symptoms/diet/optional-`Hb` intake form stored in SQLite.

## Phase 3: On-Device AI Risk Prediction, Recommendations & Offline PDF
**Goal:** Train and export the offline anemia classifier (`XGBoost` or two-path `Random Forest`), enforce clinical red-flag rules, display localized guidance, and generate Devanagari-safe PDFs locally.

**Completed Plans in Phase 3:**
- `03-01-PLAN.md`: NHM RBSK/RKSK & WHO A4 offline HTML-to-PDF template (`reportPdfTemplate.ts`), interactive `ReportPreviewScreen` with privacy redaction & collapsible sections, and `expo-print` / `expo-sharing` offline PDF viewer/export (`VERIFIED` via `ReportPdf.test.tsx`).

## Phase 4: Firebase Two-Way Sync, Healthcare Worker & Student Flows
**Goal:** Wire Firebase Auth + Firestore Security Rules + SQLite Outbox two-way sync, plus Healthcare Worker follow-up management, Admin approval, and Student dashboard views.

## Phase 5: `Know More` Assistant & Security Hardening
**Goal:** Add offline WHO/NHM educational cards, optional online PII-safe FastAPI RAG/LLM Q&A, SQLCipher verification, and full offline/sync testing.
