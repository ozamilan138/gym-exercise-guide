import { EXERCISES, type ExerciseItem } from '@/data/exercises';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type WeightUnit = 'kg' | 'lb';

export interface PlannedExercise {
  id: string;
  /** Matches ExerciseItem.id in EXERCISES, or null for custom exercises */
  exerciseId: string | null;
  /** Optional TalktoFit clip id for 3D preview thumbnail/modal */
  clipId: string | null;
  name: string;
  label: string;
}

export interface DayPlan {
  focus: string;
  items: PlannedExercise[];
}

export type WeekPlan = Record<DayKey, DayPlan>;

export interface WorkoutLog {
  id?: string;
  log_date: string; // YYYY-MM-DD (local date)
  day_key: DayKey;
  exercise_key: string;
  exercise_name: string;
  weight: number;
  sets: number;
  reps: number;
  unit: WeightUnit;
  updated_at?: string;
}

export interface DailySummarySnapshot {
  log_date: string;
  day_key: DayKey;
  focus: string;
  planned_count: number;
  completed_count: number;
  total_sets: number;
  total_reps: number;
  total_volume: number;
  est_1rm: number;
  est_1rm_name: string | null;
  hold_minutes: number;
  est_kcal_low: number | null;
  est_kcal_high: number | null;
  body_weight_kg: number | null;
  unit: WeightUnit;
  updated_at?: string;
}

export const DAYS_META: { key: DayKey; short: string; label: string }[] = [
  { key: 'mon', short: 'Mon', label: 'Monday' },
  { key: 'tue', short: 'Tue', label: 'Tuesday' },
  { key: 'wed', short: 'Wed', label: 'Wednesday' },
  { key: 'thu', short: 'Thu', label: 'Thursday' },
  { key: 'fri', short: 'Fri', label: 'Friday' },
  { key: 'sat', short: 'Sat', label: 'Saturday' },
  { key: 'sun', short: 'Sun', label: 'Sunday' },
];

/** Extra built-in Forearm exercise mapped to the real Reverse EZ-bar 3D clip */
export const FOREARM_EXTRA: ExerciseItem = {
  id: 'reverse-ez-bar-forearm',
  clipId: 'ez-bar-reverse-preacher-curl',
  group: 'biceps',
  area: 'Forearms',
  name: 'Reverse EZ-bar curl',
  cue: 'Keep wrists firm and neutral as you curl overhand.',
  tip: 'Use lighter weight than regular curls and lower slowly to work the forearms.',
  steps: [
    'Grip the EZ-bar overhand with palms facing down.',
    'Keep elbows tucked steady against the pad or your sides.',
    'Curl smoothly upward while keeping wrists straight.',
    'Lower slowly under full control.',
  ],
};

export const ALL_TRACKABLE_EXERCISES: ExerciseItem[] = [...EXERCISES, FOREARM_EXTRA];

function fromGroup(group: ExerciseItem['group']): PlannedExercise[] {
  return EXERCISES.filter((e) => e.group === group).map((e) => ({
    id: e.id,
    exerciseId: e.id,
    clipId: e.clipId,
    name: e.name,
    label: e.group.charAt(0).toUpperCase() + e.group.slice(1),
  }));
}

function forearmItem(): PlannedExercise {
  return {
    id: FOREARM_EXTRA.id,
    exerciseId: FOREARM_EXTRA.id,
    clipId: FOREARM_EXTRA.clipId,
    name: FOREARM_EXTRA.name,
    label: 'Forearm',
  };
}

export function buildDefaultPlan(): WeekPlan {
  return {
    mon: {
      focus: 'Back & Biceps',
      items: [...fromGroup('back'), ...fromGroup('biceps')],
    },
    tue: {
      focus: 'Chest, Triceps & Abs',
      items: [...fromGroup('chest'), ...fromGroup('triceps'), ...fromGroup('abs')],
    },
    wed: {
      focus: 'Legs & Shoulders',
      items: [...fromGroup('legs'), ...fromGroup('shoulders')],
    },
    thu: {
      focus: 'Back, Biceps & Abs',
      items: [...fromGroup('back'), ...fromGroup('biceps'), ...fromGroup('abs')],
    },
    fri: {
      focus: 'Chest, Triceps & Forearm',
      items: [...fromGroup('chest'), ...fromGroup('triceps'), forearmItem()],
    },
    sat: {
      focus: 'Legs, Shoulders & Abs',
      items: [...fromGroup('legs'), ...fromGroup('shoulders'), ...fromGroup('abs')],
    },
    sun: {
      focus: 'Rest day',
      items: [],
    },
  };
}

export function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getDayKeyForDate(isoDate: string): DayKey {
  const [y, m, d] = isoDate.split('-').map(Number);
  const jsDay = new Date(y, m - 1, d).getDay(); // 0=Sun..6=Sat
  const map: DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay];
}

export function formatReadableDate(isoDate: string): string {
  const today = getTodayISO();
  if (isoDate === today) return 'Today';
  if (isoDate === shiftISO(today, -1)) return 'Yesterday';
  if (isoDate === shiftISO(today, 1)) return 'Tomorrow';
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function makeCustomKey(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `custom-${slug || 'exercise'}-${Date.now().toString(36).slice(-4)}`;
}

export function findExerciseByPlanned(item: PlannedExercise): ExerciseItem | null {
  if (!item.exerciseId) return null;
  return ALL_TRACKABLE_EXERCISES.find((e) => e.id === item.exerciseId) ?? null;
}
