import {
  ALL_TRACKABLE_EXERCISES,
  type DailySummarySnapshot,
  type DayKey,
  type DayPlan,
  type WeightUnit,
  type WorkoutLog,
} from '@/data/defaultSplit';
import { convertWeight } from '@/lib/coach';
import { decodeTreadmill, getExerciseLogConfig } from '@/lib/exerciseLogConfig';

export interface ActiveCalorieEstimate {
  low: number;
  high: number;
  mid: number;
  activeMinutes: number;
  sessionMinutes: number;
}

export interface MuscleWeeklySets {
  muscle: string;
  sets: number;
  targetMin: number;
  targetMax: number;
}

export interface TopEstimated1RM {
  exerciseKey: string;
  exerciseName: string;
  value: number;
  weight: number;
  reps: number;
}

const COMPOUND_HEAVY_RE =
  /\b(bench|press|row|pulldown|squat|deadlift|leg press)\b/i;

const LIGHT_CORE_RE =
  /\b(plank|crunch|captain'?s chair|dead bug|bird dog|cat-?cow|arm circle|leg swing|external rotation)\b/i;

const CARDIO_RE = /\b(cardio|treadmill|walk|jog|run|cycle|cycling|bike|rowing)\b/i;

/**
 * 2024 Adult Compendium of Physical Activities MET values.
 * Active kcal above rest uses (MET - 1) so resting burn is not double-counted.
 */
export function getExerciseMET(exerciseKey: string, exerciseName: string): number {
  const cfg = getExerciseLogConfig(exerciseKey, exerciseName);
  const text = `${exerciseKey} ${exerciseName}`;

  if (cfg.mode === 'cardio_run') return 7.0;

  if (cfg.mode === 'time') {
    if (CARDIO_RE.test(text)) return 4.0;
    return 2.8;
  }

  if (cfg.mode === 'bw_reps') {
    if (LIGHT_CORE_RE.test(text)) return 2.8;
    return 3.8;
  }

  if (COMPOUND_HEAVY_RE.test(text)) return 5.0;
  return 3.5;
}

/**
 * Estimated active calories above rest for a set of workout logs.
 * Returns a +/-20% range because strength-training energy cost varies widely.
 */
export function estimateActiveCalories(
  entries: WorkoutLog[],
  bodyWeightKg: number | null
): ActiveCalorieEstimate | null {
  if (!entries.length || !bodyWeightKg || bodyWeightKg < 20) return null;

  let activeMinutes = 0;
  let sessionMinutes = 0;
  let rawActiveKcal = 0;

  for (const entry of entries) {
    const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);

    // ACSM metabolic equation for treadmill running / walking using exact speed + incline
    if (cfg.mode === 'cardio_run') {
      const t = decodeTreadmill(entry);
      const v = (t.speedKmh * 1000) / 60; // m/min
      const g = t.inclinePct / 100; // fractional grade
      const vo2 =
        t.speedKmh >= 6.5 ? 3.5 + 0.2 * v + 0.9 * v * g : 3.5 + 0.1 * v + 1.8 * v * g;
      const runMet = Math.max(1.5, vo2 / 3.5);
      activeMinutes += t.minutes;
      sessionMinutes += t.minutes;
      rawActiveKcal += (runMet - 1) * bodyWeightKg * (t.minutes / 60);
      continue;
    }

    const met = getExerciseMET(entry.exercise_key, entry.exercise_name);
    const sets = Math.max(1, entry.sets);

    if (cfg.mode === 'time') {
      const mins = Math.max(0.5, entry.weight) * sets;
      activeMinutes += mins;
      sessionMinutes += mins + Math.max(0, sets - 1) * 0.5;
      rawActiveKcal += (met - 1) * bodyWeightKg * (mins / 60);
      continue;
    }

    // ~3 seconds per controlled rep plus short between-set transition metabolic elevation
    const reps = Math.max(1, entry.reps);
    const workMins = (sets * reps * 3) / 60;
    const isCompound = COMPOUND_HEAVY_RE.test(`${entry.exercise_key} ${entry.exercise_name}`);
    const restPerSet = isCompound ? 1.5 : 1.0;
    const estSessionMins = workMins + sets * restPerSet;

    activeMinutes += workMins;
    sessionMinutes += estSessionMins;

    // Apply MET above rest across active work + scaled EPOC recovery (~45% of rest cost)
    const effectiveHours = (workMins + sets * restPerSet * 0.45) / 60;
    rawActiveKcal += (met - 1) * bodyWeightKg * effectiveHours;
  }

  const mid = Math.round(rawActiveKcal);
  if (mid <= 0) return null;

  const low = Math.max(5, Math.round((rawActiveKcal * 0.8) / 5) * 5);
  const high = Math.max(low + 5, Math.round((rawActiveKcal * 1.2) / 5) * 5);

  return {
    low,
    high,
    mid,
    activeMinutes: Math.round(activeMinutes),
    sessionMinutes: Math.round(sessionMinutes),
  };
}

/**
 * Epley estimated 1-rep max (exact for 1 rep, reliable up to ~12 reps).
 */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  const cappedReps = Math.min(reps, 20);
  return Math.round(weight * (1 + cappedReps / 30) * 10) / 10;
}

export function getBestEstimated1RM(
  entries: WorkoutLog[],
  unit: WeightUnit
): TopEstimated1RM | null {
  let best: TopEstimated1RM | null = null;
  for (const entry of entries) {
    const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);
    if (cfg.mode !== 'weighted_reps' || entry.weight <= 0) continue;
    const w = convertWeight(entry.weight, entry.unit, unit);
    const val = estimate1RM(w, entry.reps);
    if (!best || val > best.value) {
      best = {
        exerciseKey: entry.exercise_key,
        exerciseName: entry.exercise_name,
        value: val,
        weight: Math.round(w * 10) / 10,
        reps: entry.reps,
      };
    }
  }
  return best;
}

export function getMuscleGroupLabel(exerciseKey: string, exerciseName: string): string {
  const match = ALL_TRACKABLE_EXERCISES.find((e) => e.id === exerciseKey);
  if (match) {
    if (match.area === 'Forearms') return 'Forearms';
    return match.group.charAt(0).toUpperCase() + match.group.slice(1);
  }
  const n = exerciseName.toLowerCase();
  if (/bench|chest|fly|pec/.test(n)) return 'Chest';
  if (/lat|row|pull-?up|back extension|face pull/.test(n)) return 'Back';
  if (/squat|leg|calf|hamstring|quad|lunge/.test(n)) return 'Legs';
  if (/shoulder|delt|overhead press|lateral raise/.test(n)) return 'Shoulders';
  if (/bicep|hammer|preacher|curl/.test(n)) return 'Biceps';
  if (/tricep|pushdown|overhead.*ext|dip/.test(n)) return 'Triceps';
  if (/plank|crunch|ab|woodchop|chair/.test(n)) return 'Abs';
  if (/wrist|forearm/.test(n)) return 'Forearms';
  return 'Other';
}

const WEEKLY_MUSCLE_ORDER = ['Chest', 'Back', 'Legs', 'Shoulders', 'Biceps', 'Triceps', 'Abs', 'Forearms'];

/**
 * Counts hard working sets per muscle group over the rolling 7 days ending on endDate.
 * Standard hypertrophy range is 10-20 hard sets per muscle group per week.
 */
export function getWeeklySetsByMuscle(
  logs: WorkoutLog[],
  endDate: string
): MuscleWeeklySets[] {
  const [y, m, d] = endDate.split('-').map(Number);
  if (!y || !m || !d) return [];

  const startDt = new Date(y, m - 1, d);
  startDt.setDate(startDt.getDate() - 6);
  const startISO = `${startDt.getFullYear()}-${String(startDt.getMonth() + 1).padStart(2, '0')}-${String(startDt.getDate()).padStart(2, '0')}`;

  const counts = new Map<string, number>();
  for (const log of logs) {
    if (log.log_date < startISO || log.log_date > endDate) continue;
    // Skip warm-ups and cardio from weekly muscle hypertrophy sets
    if (log.exercise_key.startsWith('wu-') || log.exercise_key === 'treadmill-run') continue;
    const muscle = getMuscleGroupLabel(log.exercise_key, log.exercise_name);
    if (muscle === 'Cardio') continue;
    counts.set(muscle, (counts.get(muscle) ?? 0) + log.sets);
  }

  return WEEKLY_MUSCLE_ORDER.map((muscle) => ({
    muscle,
    sets: counts.get(muscle) ?? 0,
    targetMin: 10,
    targetMax: 20,
  })).filter((m) => m.sets > 0 || ['Chest', 'Back', 'Legs', 'Shoulders'].includes(m.muscle));
}

export function getTotalHoldMinutes(entries: WorkoutLog[]): number {
  let mins = 0;
  for (const entry of entries) {
    const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);
    if (cfg.mode !== 'time') continue;
    if (CARDIO_RE.test(`${entry.exercise_key} ${entry.exercise_name}`)) continue;
    mins += Math.max(0, entry.weight) * Math.max(1, entry.sets);
  }
  return Math.round(mins * 10) / 10;
}

export function getTotalCardioMinutes(entries: WorkoutLog[]): number {
  let mins = 0;
  for (const entry of entries) {
    const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);
    if (cfg.mode === 'cardio_run') {
      mins += decodeTreadmill(entry).minutes;
      continue;
    }
    if (cfg.mode !== 'time') continue;
    if (!CARDIO_RE.test(`${entry.exercise_key} ${entry.exercise_name}`)) continue;
    mins += Math.max(0, entry.weight) * Math.max(1, entry.sets);
  }
  return Math.round(mins * 10) / 10;
}

/** Build a persistent daily summary snapshot to save alongside workout logs. */
export function buildDailySummarySnapshot(
  logDate: string,
  dayKey: DayKey,
  dayPlan: DayPlan,
  entriesForDate: WorkoutLog[],
  unit: WeightUnit,
  bodyWeightKg: number | null
): DailySummarySnapshot {
  let totalSets = 0;
  let totalReps = 0;
  let totalVolume = 0;

  for (const entry of entriesForDate) {
    const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);
    if (cfg.mode === 'cardio_run') continue;
    totalSets += entry.sets;
    if (cfg.mode === 'time') continue;
    totalReps += entry.sets * entry.reps;
    if (cfg.mode === 'weighted_reps') {
      const w = convertWeight(entry.weight, entry.unit, unit);
      totalVolume += w * entry.sets * entry.reps;
    }
  }

  const completedPlanned = dayPlan.items.filter((item) =>
    entriesForDate.some((e) => e.exercise_key === item.id)
  ).length;

  const best1RM = getBestEstimated1RM(entriesForDate, unit);
  const holdMinutes = getTotalHoldMinutes(entriesForDate);
  const cal = estimateActiveCalories(entriesForDate, bodyWeightKg);

  return {
    log_date: logDate,
    day_key: dayKey,
    focus: dayPlan.focus,
    planned_count: dayPlan.items.length,
    completed_count: completedPlanned,
    total_sets: totalSets,
    total_reps: totalReps,
    total_volume: Math.round(totalVolume * 100) / 100,
    est_1rm: best1RM ? best1RM.value : 0,
    est_1rm_name: best1RM ? best1RM.exerciseName : null,
    hold_minutes: holdMinutes,
    est_kcal_low: cal ? cal.low : null,
    est_kcal_high: cal ? cal.high : null,
    body_weight_kg: bodyWeightKg,
    unit,
    updated_at: new Date().toISOString(),
  };
}
