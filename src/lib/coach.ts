import type { WeightUnit, WorkoutLog } from '@/data/defaultSplit';
import { getSupabase } from '@/lib/supabase';
import { decodeTreadmill, encodeTreadmill, formatMinutes, getExerciseLogConfig } from '@/lib/exerciseLogConfig';

export interface CoachSuggestion {
  targetWeight: number;
  targetSets: number;
  targetReps: number;
  tip: string;
  source: 'coach' | 'ai';
}

const COMPOUND_RE =
  /\b(press|row|pulldown|squat|deadlift|lunge|chin[- ]?up|pull[- ]?up|dip|hip thrust|leg press|rdl|split squat|bench)\b/i;

const aiCache = new Map<string, CoachSuggestion>();

export function clampDefaultSets(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 2;
  return Math.min(10, Math.max(1, n));
}

export function convertWeight(weight: number, from: WeightUnit, to: WeightUnit): number {
  if (from === to) return weight;
  return to === 'lb' ? weight * 2.20462 : weight / 2.20462;
}

function roundWeight(value: number, unit: WeightUnit): number {
  if (value <= 0) return 0;
  const step = unit === 'lb' ? 2.5 : 0.5;
  return Math.round(value / step) * step;
}

export function formatWeight(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(/\.0$/, '');
}

export function getShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * Deterministic double-progression strength-coach recommendation.
 * Expects `recentLogs` sorted newest-first (excluding the current date).
 */
export function getLocalCoachSuggestion(
  exerciseName: string,
  recentLogs: WorkoutLog[],
  unit: WeightUnit,
  defaultSets: number
): CoachSuggestion | null {
  if (!recentLogs.length) return null;

  const sets = clampDefaultSets(defaultSets);
  const latest = recentLogs[0];
  const prev = recentLogs[1];
  const cfg = getExerciseLogConfig(latest.exercise_key, exerciseName);

  // Treadmill running session: suggest +1 min at the same speed & incline
  if (cfg.mode === 'cardio_run') {
    const t = decodeTreadmill(latest);
    const nextMin = Math.min(180, Math.round((t.minutes + 1) * 10) / 10);
    const encoded = encodeTreadmill(nextMin, t.speedKmh, t.inclinePct);
    return {
      targetWeight: encoded.weight,
      targetSets: encoded.sets,
      targetReps: encoded.reps,
      tip: `Hold ${t.speedKmh} km/h (${t.inclinePct}%) and add 1 min.`,
      source: 'coach',
    };
  }

  // Time-only exercises (e.g. Plank, cardio): suggest gradual minute increase
  if (cfg.mode === 'time') {
    const curMin = latest.weight > 0 ? latest.weight : cfg.defaultTime;
    const nextMin = Math.round((curMin + 0.5) * 100) / 100;
    return {
      targetWeight: nextMin,
      targetSets: sets,
      targetReps: 1,
      tip: `Hold steady form. Add 0.5 min to reach ${formatMinutes(nextMin)}.`,
      source: 'coach',
    };
  }

  // Bodyweight reps (e.g. Pull-ups, Decline crunch, Captain's chair)
  if (cfg.mode === 'bw_reps') {
    const nextReps = latest.reps + 1;
    return {
      targetWeight: 0,
      targetSets: sets,
      targetReps: nextReps,
      tip: `Keep strict form and add 1 clean rep.`,
      source: 'coach',
    };
  }

  const latestWeight = roundWeight(convertWeight(latest.weight, latest.unit, unit), unit);
  const prevWeight = prev ? roundWeight(convertWeight(prev.weight, prev.unit, unit), unit) : null;
  const isCompound = COMPOUND_RE.test(exerciseName);

  // 1. Rep drop compared to the session before at same or higher weight
  if (prev && prevWeight !== null && latestWeight >= prevWeight && latest.reps <= prev.reps - 2) {
    if (latest.reps <= prev.reps - 4 && latestWeight > 0) {
      const reduced = roundWeight(latestWeight * 0.95, unit);
      return {
        targetWeight: reduced,
        targetSets: sets,
        targetReps: Math.max(8, Math.min(12, prev.reps)),
        tip: `Reps dropped fast. Lower to ${formatWeight(reduced)} ${unit} for clean form.`,
        source: 'coach',
      };
    }
    return {
      targetWeight: latestWeight,
      targetSets: sets,
      targetReps: prev.reps,
      tip: `Reps dropped last time. Hold ${formatWeight(latestWeight)} ${unit} and match ${prev.reps}.`,
      source: 'coach',
    };
  }

  // 2. Earned a weight increase (12+ reps on latest session)
  if (latest.reps >= 12) {
    if (latestWeight <= 0) {
      return {
        targetWeight: 0,
        targetSets: sets,
        targetReps: latest.reps + 2,
        tip: 'Strong reps. Add 2 reps or slow the lowering phase.',
        source: 'coach',
      };
    }
    const jump =
      unit === 'lb'
        ? isCompound
          ? 5
          : 2.5
        : isCompound
          ? 2.5
          : latestWeight < 15
            ? 1
            : 2;
    const nextWeight = roundWeight(latestWeight + jump, unit);
    return {
      targetWeight: nextWeight,
      targetSets: sets,
      targetReps: 8,
      tip: `Hit ${latest.reps} reps. Add ${formatWeight(jump)} ${unit} and reset to 8 reps.`,
      source: 'coach',
    };
  }

  // 3. Too heavy for clean hypertrophy reps (<= 5 reps twice in a row)
  if (
    latestWeight > 0 &&
    latest.reps <= 5 &&
    prev &&
    prevWeight !== null &&
    latestWeight === prevWeight &&
    prev.reps <= 5
  ) {
    const reduced = roundWeight(latestWeight * 0.95, unit);
    return {
      targetWeight: reduced,
      targetSets: sets,
      targetReps: 8,
      tip: `Weight feels heavy. Drop to ${formatWeight(reduced)} ${unit} and rebuild 8 reps.`,
      source: 'coach',
    };
  }

  // 4. Double-progression sweet spot (6-11 reps): hold weight, add 1 rep
  if (latestWeight <= 0) {
    return {
      targetWeight: 0,
      targetSets: sets,
      targetReps: latest.reps + 1,
      tip: `Hold bodyweight and add 1 clean rep.`,
      source: 'coach',
    };
  }

  return {
    targetWeight: latestWeight,
    targetSets: sets,
    targetReps: Math.min(12, latest.reps + 1),
    tip: `Keep ${formatWeight(latestWeight)} ${unit} and add 1 strict rep.`,
    source: 'coach',
  };
}

/**
 * Ask the Supabase `coach-suggest` Edge Function (Gemini) for a tailored target.
 * Always falls back cleanly to `getLocalCoachSuggestion` if unconfigured or offline.
 */
export async function fetchAiCoachSuggestion(
  exerciseName: string,
  recentLogs: WorkoutLog[],
  unit: WeightUnit,
  defaultSets: number
): Promise<CoachSuggestion | null> {
  const local = getLocalCoachSuggestion(exerciseName, recentLogs, unit, defaultSets);
  if (!recentLogs.length) return null;

  const latest = recentLogs[0];
  const sets = clampDefaultSets(defaultSets);
  const cacheKey = `${exerciseName}|${latest.log_date}|${latest.weight}|${latest.sets}|${latest.reps}|${unit}|${sets}`;
  const cached = aiCache.get(cacheKey);
  if (cached) return cached;

  const supabase = getSupabase();
  if (!supabase) return local;

  try {
    const { data, error } = await supabase.functions.invoke('coach-suggest', {
      body: {
        exerciseName,
        unit,
        defaultSets: sets,
        recentLogs: recentLogs.slice(0, 6).map((l) => ({
          log_date: l.log_date,
          weight: l.weight,
          sets: l.sets,
          reps: l.reps,
          unit: l.unit,
        })),
      },
    });

    if (error || !data || data.fallback) return local;

    const targetWeight = Math.max(0, Number(data.targetWeight));
    const targetSets = clampDefaultSets(data.targetSets ?? sets);
    const targetReps = Math.min(100, Math.max(1, Math.round(Number(data.targetReps ?? local?.targetReps ?? 10))));
    const tip = String(data.tip ?? '').trim();

    if (!Number.isFinite(targetWeight) || !tip) return local;

    const suggestion: CoachSuggestion = {
      targetWeight: roundWeight(targetWeight, unit),
      targetSets,
      targetReps,
      tip,
      source: 'ai',
    };
    aiCache.set(cacheKey, suggestion);
    return suggestion;
  } catch {
    return local;
  }
}
