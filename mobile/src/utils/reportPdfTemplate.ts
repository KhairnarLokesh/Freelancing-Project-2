import type {
  HealthReportItem,
  StudentRecord,
} from '../db/seedData';
import type {
  MenstrualBaselineRow,
  PeriodLogRow,
  SymptomLogRow,
} from '../db/types';
import type { RiskLevel } from '../types/navigation';
import { formatReadableDate } from './cycleHelpers';

export interface StructuredReportContext {
  report: HealthReportItem;
  student?: StudentRecord | null;
  baseline?: MenstrualBaselineRow | null;
  periodLog?: PeriodLogRow | null;
  symptomLog?: SymptomLogRow | null;
  allStudents?: StudentRecord[];
  redactPii?: boolean;
}

function escapeHtml(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function riskBadgeStyle(risk: RiskLevel | undefined): {
  bg: string;
  fg: string;
  border: string;
  label: string;
} {
  if (risk === 'High') {
    return {
      bg: '#FAE8E7',
      fg: '#B3251D',
      border: '#B3251D',
      label: 'HIGH RISK — PHC Referral Recommended',
    };
  }
  if (risk === 'Medium') {
    return {
      bg: '#FFF4D8',
      fg: '#B16A00',
      border: '#B16A00',
      label: 'MEDIUM RISK — Monitoring & Diet Support',
    };
  }
  return {
    bg: '#EAF6EF',
    fg: '#2E7D4E',
    border: '#2E7D4E',
    label: 'LOW RISK — Routine Wellness Tracking',
  };
}

function getCareRecommendations(
  risk: RiskLevel,
  teaAfterMeals: boolean,
): { diet: string; hygiene: string; followUp: string } {
  const teaNote = teaAfterMeals
    ? ' Avoid tea/coffee for at least 1 hour before and after meals.'
    : '';

  if (risk === 'High') {
    return {
      diet: `Prioritize daily iron-rich foods (palak, methi, chana, ragi, jaggery, dates) paired with Vitamin C (lemon/amla).${teaNote}`,
      hygiene:
        'Change sanitary pads every 4–6 hours (or sooner if soaked every 1–2 hrs). Track pad count daily.',
      followUp:
        'Refer promptly to the nearest Primary Health Centre (PHC) / ANM for confirmatory Hb blood test and doctor evaluation.',
    };
  }
  if (risk === 'Medium') {
    return {
      diet: `Include iron-rich greens, lentils, roasted chana, and jaggery with lemon or guava daily.${teaNote}`,
      hygiene:
        'Maintain clean pad/cloth changes every 4–6 hours and log cycle dates monthly.',
      followUp:
        'Schedule teacher/health-worker follow-up and re-screen in 4 weeks.',
    };
  }
  return {
    diet: `Continue balanced iron-rich meals and adequate hydration.${teaNote}`,
    hygiene:
      'Continue safe menstrual hygiene practices and regular period logging.',
    followUp: 'Continue routine school wellness screening next quarter.',
  };
}

/**
 * Generates an NHM RBSK/RKSK & WHO-aligned A4 HTML document for offline
 * PDF export (`expo-print` + `expo-sharing`). Uses inline SVG only (0 network calls).
 */
export function buildReportPdfHtml(ctx: StructuredReportContext): string {
  const { report, student, baseline, periodLog, symptomLog, allStudents, redactPii } = ctx;

  // School / Class Summary Report path (Teacher/Consultant)
  if (!student) {
    const list = allStudents ?? [];
    const highCount = list.filter((s) => s.riskLevel === 'High').length;
    const medCount = list.filter((s) => s.riskLevel === 'Medium').length;
    const lowCount = list.filter((s) => s.riskLevel === 'Low').length;

    const rowsHtml = list
      .map(
        (s) => `
        <tr>
          <td>${escapeHtml(s.externalId)}</td>
          <td>${redactPii ? `Student #${escapeHtml(s.externalId)}` : escapeHtml(s.name)}</td>
          <td>${escapeHtml(s.classSection)}</td>
          <td>${escapeHtml(s.flow)}</td>
          <td>${s.hemoglobin !== null ? `${escapeHtml(s.hemoglobin)} g/dL` : 'Not recorded'}</td>
          <td><strong>${escapeHtml(s.riskLevel)}</strong></td>
        </tr>`,
      )
      .join('');

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: 'Noto Sans Devanagari', Arial, sans-serif; color: #2E1724; margin: 0; font-size: 12px; line-height: 1.45; }
    .header { background: #B02967; color: #fff; padding: 16px 20px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; }
    .header h1 { margin: 0; font-size: 18px; }
    .header p { margin: 3px 0 0; font-size: 11px; opacity: 0.9; }
    .kpis { display: flex; gap: 10px; margin: 14px 0; }
    .kpi { flex: 1; border: 1px solid #F0CFDB; border-radius: 8px; padding: 10px; text-align: center; background: #FFF7FA; }
    .kpi strong { display: block; font-size: 18px; color: #8A2946; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { border: 1px solid #E4C7D2; padding: 7px 8px; text-align: left; font-size: 11px; }
    th { background: #FEF1F5; color: #8A2946; font-weight: 700; }
    .disclaimer { margin-top: 16px; padding: 10px; border: 1px solid #E48AB0; background: #FFF7FA; border-radius: 8px; font-size: 11px; color: #795967; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Sakhi Care — School Screening Summary</h1>
      <p>${escapeHtml(report.title)} • ${escapeHtml(report.subtitle)} • Offline Local Record</p>
    </div>
    <div>Report #${escapeHtml(report.id.slice(0, 8).toUpperCase())}</div>
  </div>
  <div class="kpis">
    <div class="kpi"><strong>${list.length}</strong>Total Screened</div>
    <div class="kpi"><strong>${highCount}</strong>High Risk</div>
    <div class="kpi"><strong>${medCount}</strong>Medium Risk</div>
    <div class="kpi"><strong>${lowCount}</strong>Low Risk</div>
  </div>
  <table>
    <thead>
      <tr><th>ID</th><th>Student</th><th>Class</th><th>Flow</th><th>Hb (g/dL)</th><th>Risk Tier</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="disclaimer">
    <strong>Preliminary Screening Notice:</strong> Sakhi Care outputs support school health tracking and early referral only. They are not a medical diagnosis.
  </div>
</body>
</html>`;
  }

  // Individual Student NHM / WHO Screening-cum-Referral Report
  const resolvedRisk: RiskLevel =
    report.riskLevel ?? student.riskLevel ?? 'Low';
  const badge = riskBadgeStyle(resolvedRisk);

  const displayName = redactPii
    ? `Student #${student.externalId}`
    : student.name;
  const displayContact = redactPii
    ? '[Masked for privacy]'
    : student.guardianContact;

  const hbDisplay =
    student.hemoglobin !== null
      ? `${student.hemoglobin} g/dL`
      : 'Not recorded (never estimated)';

  const pad2Hrs = periodLog ? (periodLog.pad_every_2hrs ? 'Yes' : 'No') : 'Not checked';
  const clots = periodLog ? (periodLog.large_clots ? 'Yes' : 'No') : 'Not checked';
  const flooding = periodLog ? (periodLog.sudden_flooding ? 'Yes' : 'No') : 'Not checked';
  const missed90 = periodLog
    ? periodLog.missed_90_days
      ? 'Yes'
      : 'No'
    : student.irregularPeriods
      ? 'Irregular reported'
      : 'No';
  const missedSchool = periodLog ? `${periodLog.missed_school_days} day(s)` : '0 day(s)';
  const teaAfterMeals = Boolean(symptomLog?.tea_after_meals);
  const care = getCareRecommendations(resolvedRisk, teaAfterMeals);
  const lmpText = baseline?.lmp_unknown
    ? 'Not remembered'
    : formatReadableDate(periodLog?.start_date ?? baseline?.lmp_date ?? student.lastPeriodDate);

  const factorsList = student.contributingFactors ?? [];
  const factorsHtml = (factorsList.length > 0
    ? factorsList
    : ['Routine wellness screening recorded']
  )
    .map((f) => `<li>${escapeHtml(f)}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: 'Noto Sans Devanagari', Arial, sans-serif; color: #2E1724; margin: 0; font-size: 11.5px; line-height: 1.45; }
    .header { background: #B02967; color: #fff; padding: 14px 18px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .header h1 { margin: 0; font-size: 17px; letter-spacing: 0.2px; }
    .header p { margin: 2px 0 0; font-size: 10.5px; color: #FFE3ED; }
    .meta-right { text-align: right; font-size: 10.5px; }
    .section { margin-top: 12px; border: 1px solid #F0CFDB; border-radius: 8px; overflow: hidden; }
    .section-title { background: #FEF1F5; color: #8A2946; font-weight: 800; font-size: 11.5px; padding: 6px 12px; border-bottom: 1px solid #F0CFDB; text-transform: uppercase; letter-spacing: 0.4px; }
    .grid { display: table; width: 100%; border-collapse: collapse; }
    .grid-row { display: table-row; }
    .cell { display: table-cell; width: 50%; padding: 6px 12px; border-bottom: 1px solid #FBEDF2; font-size: 11px; }
    .label { color: #795967; font-weight: 700; display: inline-block; min-width: 112px; }
    .risk-banner { margin-top: 12px; padding: 12px 14px; border-radius: 8px; border: 1.5px solid ${badge.border}; background: ${badge.bg}; }
    .risk-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .risk-title { font-size: 14px; font-weight: 800; color: ${badge.fg}; }
    .hb-pill { background: #fff; border: 1px solid ${badge.border}; border-radius: 99px; padding: 3px 10px; font-size: 11px; font-weight: 700; color: #2E1724; }
    .who-bar { margin-top: 8px; font-size: 10px; color: #5C4350; background: rgba(255,255,255,0.72); padding: 5px 8px; border-radius: 6px; }
    ul.factors { margin: 6px 0 0 18px; padding: 0; font-size: 11px; }
    .two-col { display: flex; gap: 10px; margin-top: 12px; }
    .col { flex: 1; border: 1px solid #F0CFDB; border-radius: 8px; overflow: hidden; }
    table.kv { width: 100%; border-collapse: collapse; }
    table.kv td { padding: 5px 10px; border-bottom: 1px solid #FBEDF2; font-size: 10.8px; }
    table.kv td:first-child { color: #795967; font-weight: 700; width: 54%; }
    .care-box { padding: 9px 12px; font-size: 11px; }
    .care-box p { margin: 4px 0; }
    .referral { margin-top: 12px; border: 1.5px dashed #B02967; border-radius: 8px; padding: 10px 12px; background: #FFF7FA; }
    .referral h3 { margin: 0 0 6px; font-size: 12px; color: #8A2946; }
    .sign-row { display: flex; justify-content: space-between; margin-top: 14px; font-size: 10.5px; color: #795967; }
    .disclaimer { margin-top: 10px; font-size: 10px; color: #795967; text-align: center; border-top: 1px solid #F0CFDB; padding-top: 7px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
        <circle cx="16" cy="16" r="15" fill="#FFFFFF" fill-opacity="0.2" stroke="#FFFFFF" stroke-width="1.5"/>
        <path d="M16 7C16 7 10 13.5 10 18.2C10 21.5 12.7 24 16 24C19.3 24 22 21.5 22 18.2C22 13.5 16 7 16 7Z" fill="#FFFFFF"/>
      </svg>
      <div>
        <h1>Sakhi Care Health Screening Report</h1>
        <p>Adolescent Menstrual Health &amp; Preliminary Anemia Risk Card (NHM / WHO Aligned)</p>
      </div>
    </div>
    <div class="meta-right">
      <div><strong>Report ID:</strong> ${escapeHtml(report.id.slice(0, 8).toUpperCase())}</div>
      <div><strong>Screened:</strong> ${escapeHtml(student.screenedOn)}</div>
      <div>Offline Local Record</div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Student &amp; School Particulars</div>
    <div class="grid">
      <div class="grid-row">
        <div class="cell"><span class="label">Student Name:</span> ${escapeHtml(displayName)}</div>
        <div class="cell"><span class="label">Student ID:</span> ${escapeHtml(student.externalId)}</div>
      </div>
      <div class="grid-row">
        <div class="cell"><span class="label">Age / Class:</span> ${escapeHtml(student.age)} yrs • Class ${escapeHtml(student.classSection)}</div>
        <div class="cell"><span class="label">School:</span> ${escapeHtml(student.school)}</div>
      </div>
      <div class="grid-row">
        <div class="cell"><span class="label">Guardian Phone:</span> ${escapeHtml(displayContact)}</div>
        <div class="cell"><span class="label">Privacy Mode:</span> ${redactPii ? 'Redacted (ID Only)' : 'Full Record'}</div>
      </div>
    </div>
  </div>

  <div class="risk-banner">
    <div class="risk-top">
      <div class="risk-title">${escapeHtml(badge.label)}</div>
      <div class="hb-pill">Hemoglobin (Hb): ${escapeHtml(hbDisplay)}</div>
    </div>
    <div class="who-bar">
      <strong>WHO Adolescent Girls Reference (12–19 yrs):</strong>
      Normal &ge; 12.0 g/dL &nbsp;|&nbsp; Mild 11.0–11.9 g/dL &nbsp;|&nbsp; Moderate 8.0–10.9 g/dL &nbsp;|&nbsp; Severe &lt; 8.0 g/dL
    </div>
    <ul class="factors">${factorsHtml}</ul>
  </div>

  <div class="two-col">
    <div class="col">
      <div class="section-title">Menstrual &amp; Heavy Bleeding Profile</div>
      <table class="kv">
        <tr><td>Last Period Start</td><td>${escapeHtml(lmpText)}</td></tr>
        <tr><td>Cycle Length</td><td>${escapeHtml(student.cycleLengthDays)} days</td></tr>
        <tr><td>Bleeding Duration</td><td>${escapeHtml(student.periodDurationDays)} days</td></tr>
        <tr><td>Flow Intensity</td><td>${escapeHtml(student.flow)}</td></tr>
        <tr><td>Pad Every 1–2 Hrs</td><td>${escapeHtml(pad2Hrs)}</td></tr>
        <tr><td>Large Clots / Flooding</td><td>${escapeHtml(clots)} / ${escapeHtml(flooding)}</td></tr>
        <tr><td>Missed &gt; 90 Days</td><td>${escapeHtml(missed90)}</td></tr>
        <tr><td>School Missed</td><td>${escapeHtml(missedSchool)}</td></tr>
      </table>
    </div>
    <div class="col">
      <div class="section-title">Symptoms &amp; Nutrition</div>
      <table class="kv">
        <tr><td>Reported Symptoms</td><td>${escapeHtml((student.reportedSymptoms ?? []).join(', ') || 'None reported')}</td></tr>
        <tr><td>Cramps Severity</td><td>${escapeHtml(symptomLog?.cramps_severity ?? 'Not recorded')}</td></tr>
        <tr><td>Dietary Habit</td><td>${escapeHtml(student.dietaryHabit)}</td></tr>
        <tr><td>Iron-Rich Food</td><td>${escapeHtml(student.ironIntake)}</td></tr>
        <tr><td>Tea After Meals</td><td>${teaAfterMeals ? 'Yes (advised 1 hr gap)' : 'No'}</td></tr>
        <tr><td>Medical History</td><td>${escapeHtml(student.medicalHistory)}</td></tr>
      </table>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Personalized Guidance &amp; Follow-Up Plan</div>
    <div class="care-box">
      <p><strong>Nutrition:</strong> ${escapeHtml(care.diet)}</p>
      <p><strong>Menstrual Hygiene:</strong> ${escapeHtml(care.hygiene)}</p>
      <p><strong>Follow-Up Action:</strong> ${escapeHtml(care.followUp)}</p>
    </div>
  </div>

  <div class="referral">
    <h3>PHC / ANM Referral &amp; Clinic Feedback</h3>
    <div><strong>Referred To:</strong> ${resolvedRisk === 'High' ? 'Nearest Primary Health Centre (PHC) — Priority Checkup' : resolvedRisk === 'Medium' ? 'School Nurse / ANM Follow-Up (4 weeks)' : 'Routine School Screening'}</div>
    <div class="sign-row">
      <span>Confirmed Lab Hb: ____________ g/dL</span>
      <span>Medical Officer / ANM Remarks &amp; Signature: ________________________</span>
    </div>
  </div>

  <div class="disclaimer">
    <strong>Preliminary Screening Disclaimer:</strong> This Sakhi Care report is a preliminary screening summary for awareness and referral support only. It is not a medical diagnosis.
  </div>
</body>
</html>`;
}
