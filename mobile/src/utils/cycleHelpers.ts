export interface CyclePrediction {
  status: 'predicted' | 'due_today' | 'overdue' | 'unknown_lmp' | 'pre_menarche';
  cycleDay: number | null;
  daysUntilNext: number | null;
  nextPeriodIso: string | null;
  headline: string;
  subline: string;
}

export interface DoctorSuggestion {
  tone: 'info' | 'attention' | 'urgent';
  title: string;
  message: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function daysAgoIsoDate(daysAgo: number): string {
  const d = new Date(Date.now() - daysAgo * MS_PER_DAY);
  return d.toISOString().slice(0, 10);
}

export function formatReadableDate(isoOrDisplay: string | null | undefined): string {
  if (!isoOrDisplay) return 'Not recorded yet';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoOrDisplay.trim());
  if (!match) return isoOrDisplay;
  const [, y, m, d] = match;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const monthName = months[Number(m) - 1] ?? m;
  return `${d} ${monthName} ${y}`;
}

export function predictNextPeriod(params: {
  menarcheStarted: boolean;
  lmpDate: string | null;
  lmpUnknown: boolean;
  cycleLengthDays: number | null;
  todayIso?: string;
}): CyclePrediction {
  if (!params.menarcheStarted) {
    return {
      status: 'pre_menarche',
      cycleDay: null,
      daysUntilNext: null,
      nextPeriodIso: null,
      headline: 'Growing & staying strong',
      subline:
        'Your period has not started yet—you can still track energy, tiredness & healthy food.',
    };
  }

  if (params.lmpUnknown || !params.lmpDate) {
    return {
      status: 'unknown_lmp',
      cycleDay: null,
      daysUntilNext: null,
      nextPeriodIso: null,
      headline: 'Ready when you are',
      subline:
        'Tap "Record My Period" the next time your period starts to unlock cycle predictions.',
    };
  }

  const parsedLmp = Date.parse(`${params.lmpDate}T00:00:00Z`);
  if (Number.isNaN(parsedLmp)) {
    return {
      status: 'unknown_lmp',
      cycleDay: null,
      daysUntilNext: null,
      nextPeriodIso: null,
      headline: 'Log your latest period date',
      subline: 'Update your start date so Sakhi Care can track your cycle gently.',
    };
  }

  const todayStr = params.todayIso ?? todayIsoDate();
  const parsedToday = Date.parse(`${todayStr}T00:00:00Z`);
  const cycleLen = params.cycleLengthDays ?? 28;
  const elapsedDays = Math.max(
    0,
    Math.floor((parsedToday - parsedLmp) / MS_PER_DAY),
  );
  const cycleDay = elapsedDays + 1;
  const daysUntilNext = cycleLen - elapsedDays;
  const nextPeriodIso = new Date(parsedLmp + cycleLen * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);

  if (daysUntilNext === 0) {
    return {
      status: 'due_today',
      cycleDay,
      daysUntilNext: 0,
      nextPeriodIso,
      headline: 'Period may start around today',
      subline: `Cycle day ${cycleDay} of ${cycleLen} • Keep a spare pad ready`,
    };
  }

  if (daysUntilNext < 0) {
    const lateBy = Math.abs(daysUntilNext);
    return {
      status: 'overdue',
      cycleDay,
      daysUntilNext,
      nextPeriodIso,
      headline: `Day ${cycleDay} • Period is ~${lateBy}d later than average`,
      subline:
        lateBy >= 60
          ? 'If missed 90+ days, check in with your teacher or PHC didi.'
          : 'Teen cycles naturally shift by a few days—tap Record My Period when it starts.',
    };
  }

  return {
    status: 'predicted',
    cycleDay,
    daysUntilNext,
    nextPeriodIso,
    headline: `Next period in ~${daysUntilNext} ${daysUntilNext === 1 ? 'day' : 'days'}`,
    subline: `Cycle day ${cycleDay} of ${cycleLen} • Expected around ${formatReadableDate(nextPeriodIso)}`,
  };
}

/**
 * Generates warm, doctor-informed suggestions as a student fills period or symptom check-ins.
 */
export function getDoctorSuggestions(params: {
  flow?: 'Light' | 'Normal' | 'Heavy';
  durationDays?: number;
  padEvery2Hrs?: boolean;
  largeClots?: boolean;
  suddenFlooding?: boolean;
  missed90Days?: boolean;
  symptoms?: string[];
  ironIntake?: 'Daily' | 'Weekly' | 'Rarely';
  teaAfterMeals?: boolean;
  hemoglobin?: number | null;
}): DoctorSuggestion {
  const symptoms = params.symptoms ?? [];
  const hasSevereSign =
    (params.hemoglobin !== null &&
      params.hemoglobin !== undefined &&
      params.hemoglobin < 8.0) ||
    (params.padEvery2Hrs && (params.largeClots || params.suddenFlooding)) ||
    (params.flow === 'Heavy' &&
      (symptoms.includes('Breathlessness') || symptoms.includes('Dizziness')));

  if (hasSevereSign) {
    return {
      tone: 'urgent',
      title: 'Doctor Note: Please visit your health centre (PHC) soon',
      message:
        'Very heavy flow (changing pads every 1–2 hrs, clots, or flooding) or feeling dizzy/breathless means your body is losing iron fast. Please tell your parent, teacher, or ANM didi for a quick checkup.',
    };
  }

  if (params.missed90Days) {
    return {
      tone: 'attention',
      title: 'Doctor Note: 3+ months without a period',
      message:
        'Cycles can take 1–2 years to settle after your first period, but skipping 90+ days is worth sharing with a doctor or school health nurse so they can make sure everything is healthy.',
    };
  }

  if (
    params.flow === 'Heavy' ||
    (params.durationDays ?? 0) > 7 ||
    params.padEvery2Hrs ||
    params.largeClots ||
    params.suddenFlooding
  ) {
    return {
      tone: 'attention',
      title: 'Doctor Tip: Protect your iron during heavy days',
      message:
        'Heavy or longer bleeding (7+ days) slowly drains iron stores. Add palak, chana, ragi, or jaggery with a squeeze of lemon/amla today, and rest when you feel tired.',
    };
  }

  if (params.teaAfterMeals) {
    return {
      tone: 'attention',
      title: 'Doctor Tip: Space tea & meals by 1 hour',
      message:
        'Drinking tea or coffee right after lunch blocks iron from absorbing into your blood. Try waiting 1 hour after eating, and add lemon or guava with meals instead.',
    };
  }

  if (symptoms.length > 0 || params.ironIntake === 'Rarely') {
    return {
      tone: 'info',
      title: 'Gentle Wellness Tip',
      message:
        'Feeling tired, crampy, or low on iron foods? A warm water bag helps cramps, and simple daily foods like roasted chana, spinach, dates, and lemon boost energy.',
    };
  }

  return {
    tone: 'info',
    title: 'Looking steady!',
    message:
      'Keep logging each cycle and how you feel—even a quick check-in once a month helps Sakhi Care spot early changes for you.',
  };
}
