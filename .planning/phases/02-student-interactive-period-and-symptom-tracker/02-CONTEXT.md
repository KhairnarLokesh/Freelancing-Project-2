# Phase 2 Context — Student Interactive Period, Symptom Tracking & SQLite Persistence

**Phase:** 02 (Branch: `feature/student-period-tracker`)  
**Existing Code Anchor:** `mobile/src/screens/student/StudentDashboardScreen.tsx`, `mobile/src/screens/student/MyRiskAssessmentScreen.tsx`, `mobile/src/db/schema.ts`, `mobile/src/store/useClinicalStore.ts`, `mobile/src/store/usePreInfoStore.ts`.

## Locked Engineering & Clinical ("Doctor-to-Be") Decisions
1. **Girl-Friendly, Stigma-Free Language:**
   - Replace static or clinical jargon with warm, reassuring wording adolescent girls are comfortable with (e.g., *"Record My Period"*, *"How did your flow feel?"* → `Light & easy` / `Normal & steady` / `Very heavy`, *"How are you feeling today?"*, *"Changing a soaked pad every 1–2 hours?"*, *"Has it been 3+ months since your last period?"*).
2. **Interactive & Suggestive Clinical Guidance (Live Doctor Insights):**
   - Forms react as the student taps answers:
     - Selecting `Very heavy`, `pad every 1–2 hrs`, `large clots`, `sudden flooding`, or `duration > 7 days` surfaces a gentle, immediate doctor suggestion card (iron-rich food + Vitamin C pairing + reminder to share with teacher/PHC if tired).
     - Selecting `90+ days missed` surfaces a reassuring early-teen cycle note + PHC checkup tip.
     - Selecting `tea/coffee right after meals` gives a 1-hour spacing tip.
   - All results strictly state *"Preliminary wellness check — not a medical diagnosis."*
3. **Real SQLite Persistence Side-by-Side (No Static Demo Screen for Registered Students):**
   - `StudentRegistrationScreen` + `PreInfoCompleteScreen` persist the student profile directly into SQLite `students` (and store `activeStudentId` in `user_session` / `useAppStore`), so `StudentDashboardScreen` displays her actual name, predicted next period window (or pre-menarche wellness card), latest `period_logs`, `symptom_logs`, and real `screenings` risk level.
   - Schema v2 adds `period_logs` and `symptom_logs` tables plus HMB & nutrition columns (`pad_every_2hrs`, `large_clots`, `sudden_flooding`, `missed_90_days`, `missed_school_days`, `tea_after_meals`) while keeping full backward compatibility with `clinicalRepo` and existing Jest tests.
4. **Upgraded Local Anemia Risk Engine:**
   - `evaluateLocalRisk()` incorporates the WHO/ACOG HMB proxies (`pad_every_2hrs`, `large_clots`, `sudden_flooding`, `duration > 7 days`, `missed_90_days`) alongside symptoms, diet, and optional `Hb` (never imputing missing `Hb`).
