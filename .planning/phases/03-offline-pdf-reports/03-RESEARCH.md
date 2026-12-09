# Phase 3 Research — SakhiCare Health Screening & Referral PDF Report

**Researched:** 2026-12-09  
**Sources:** NHM India RBSK/RKSK Screening-cum-Referral Card standards, WHO Adolescent Haemoglobin Thresholds, and Expo SDK 58 (`expo-print` + `expo-sharing`) documentation.

---

## 1. How the Report Should Look (Clinical + Visual Layout)

Modelled after India's **NHM RBSK / RKSK School Screening-cum-Referral Card** combined with SakhiCare's 11 required report fields:

### Page Structure (Single-Page Clean A4 Medical Card)
1. **Top Header Band (SakhiCare Maroon `#B02967` accent strip):**
   - App Brand (`SakhiCare`) + Document Title (`Adolescent Menstrual & Anemia Screening Report`)
   - Report ID, Screening Date, Generated Mode (`Offline Local Record`), and **Preliminary Screening Badge**.
2. **Section A — Student & School Particulars (2-Column Grid):**
   - Full Name *(masked as `Student #<externalId>` when Privacy-Redacted Mode is toggled)*
   - Student ID (`externalId`), Age, Class & Section, School Name
   - Guardian Contact *(masked in Redacted Mode)*
3. **Section B — Anemia Screening Result & WHO Reference Banner:**
   - Visual Risk Meter (`Low` / `Medium` / `High Risk`) with color + text label (accessible without relying on color alone).
   - Measured Hemoglobin (`Hb g/dL`) or explicit **`Not recorded (never estimated)`**, alongside WHO Adolescent Girls (`12–19 yrs`) reference strip:
     - `>= 12.0 g/dL`: Normal | `11.0–11.9`: Mild | `8.0–10.9`: Moderate | `< 8.0`: Severe (Urgent PHC)
   - Bulleted **Key Indicators Noticed** (`contributingFactors[]`).
4. **Section C — Menstrual Health, HMB & Symptom Tables (Side-by-Side Cards):**
   - **Menstrual & HMB Profile:** Last Period Date, Cycle Length (`days`), Bleeding Duration (`days`), Flow (`Light / Normal / Heavy`), Pad every 1–2 hrs (`Yes/No`), Large Clots (`Yes/No`), Flooding (`Yes/No`), Missed > 90 days (`Yes/No`), School Days Missed.
   - **Symptoms & Nutrition:** Reported Symptoms, Cramps Severity, Dietary Habit, Iron-Rich Food Intake (`Daily / Weekly / Rarely`), Tea/Coffee After Meals (`Yes/No`), Medical History.
5. **Section D — Personalized Care Plan & PHC Referral Box:**
   - Tailored **Nutrition**, **Menstrual Hygiene**, and **Follow-Up Guidance** bullets.
   - **PHC / ANM Referral Block** (highlighted for Medium/High Risk): Referred To (`Nearest PHC / ANM`), Follow-Up Due Date, and blank `Medical Officer Remarks / Confirmed Hb` sign-off line for physical clinic visits.
6. **Footer Disclaimer:**
   - *"SakhiCare Preliminary Screening Report — For awareness and early referral support only. Not a medical diagnosis."*

---

## 2. Interactive In-App Preview + Native Separate PDF Opening

| Capability | Recommended Package / Approach | Expo Go Compatible? | Works Offline? |
| :--- | :--- | :---: | :---: |
| **HTML → Real `.pdf` File** | `expo-print` (`Print.printToFileAsync({ html })`) | Yes | Yes |
| **Open in Native Print / PDF Preview** | `expo-print` (`Print.printAsync({ html })`) | Yes | Yes |
| **Open in Separate PDF App / Save / Share** | `expo-sharing` (`Sharing.shareAsync(uri, { mimeType: 'application/pdf' })`) | Yes | Yes |
| **Devanagari & Logo Assets** | Embed `Noto Sans Devanagari` / system fallback + Base64 SVG/PNG logo (no `https://` URLs) | Yes | Yes |

### Interactive UX Flow
1. User taps **`Open`** on a report in [HealthReportsScreen.tsx](file:///k:/Coding%20Projects/sakhihcare/mobile/src/screens/clinical/HealthReportsScreen.tsx).
2. Opens a full-screen **Interactive Report Viewer** (formatted visually with expandable sections, WHO Hb gauge bar, and a **Privacy Redact Toggle** for hiding Name/Phone before sharing).
3. Two clear PDF actions in the footer:
   - **`Open as PDF`** → generates real PDF via `Print.printToFileAsync` and opens Android's native PDF/Share viewer (`Sharing.shareAsync`) or full-screen `Print.printAsync` preview.
   - **`Save / Share PDF`** → shares or saves to device Downloads via Android Share Sheet.
