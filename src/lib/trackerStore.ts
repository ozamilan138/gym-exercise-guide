import {
  buildDefaultPlan,
  type DayKey,
  type WeekPlan,
  type WeightUnit,
  type WorkoutLog,
} from '@/data/defaultSplit';
import { getSupabase } from '@/lib/supabase';

const PLAN_STORAGE_KEY = 'eightgates-plan-v1';
const LOGS_STORAGE_KEY = 'eightgates-logs-v1';
const UNIT_STORAGE_KEY = 'eightgates-unit-v1';
const DEFAULT_SETS_STORAGE_KEY = 'eightgates-default-sets-v1';

export interface LocalTrackerState {
  plan: WeekPlan;
  unit: WeightUnit;
  defaultSets: number;
  logs: WorkoutLog[];
}

function clampSets(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 2;
  return Math.min(10, Math.max(1, n));
}

export function loadLocalState(): LocalTrackerState {
  let plan = buildDefaultPlan();
  let unit: WeightUnit = 'kg';
  let defaultSets = 2;
  let logs: WorkoutLog[] = [];

  try {
    const rawPlan = localStorage.getItem(PLAN_STORAGE_KEY);
    if (rawPlan) {
      const parsed = JSON.parse(rawPlan) as Partial<WeekPlan>;
      const fallback = buildDefaultPlan();
      plan = {
        mon: parsed.mon ?? fallback.mon,
        tue: parsed.tue ?? fallback.tue,
        wed: parsed.wed ?? fallback.wed,
        thu: parsed.thu ?? fallback.thu,
        fri: parsed.fri ?? fallback.fri,
        sat: parsed.sat ?? fallback.sat,
        sun: parsed.sun ?? fallback.sun,
      };
    }
    const rawUnit = localStorage.getItem(UNIT_STORAGE_KEY);
    if (rawUnit === 'lb' || rawUnit === 'kg') unit = rawUnit;
    const rawSets = localStorage.getItem(DEFAULT_SETS_STORAGE_KEY);
    if (rawSets) defaultSets = clampSets(rawSets);
    const rawLogs = localStorage.getItem(LOGS_STORAGE_KEY);
    if (rawLogs) {
      const parsedLogs = JSON.parse(rawLogs);
      if (Array.isArray(parsedLogs)) logs = parsedLogs;
    }
  } catch {
    // Ignore storage read errors in restricted browsers
  }

  return { plan, unit, defaultSets, logs };
}

export function saveLocalPlan(plan: WeekPlan, unit: WeightUnit, defaultSets = 2) {
  try {
    localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
    localStorage.setItem(UNIT_STORAGE_KEY, unit);
    localStorage.setItem(DEFAULT_SETS_STORAGE_KEY, String(clampSets(defaultSets)));
  } catch {}
}

export function saveLocalLogs(logs: WorkoutLog[]) {
  try {
    localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
  } catch {}
}

export function clearLocalState() {
  try {
    localStorage.removeItem(PLAN_STORAGE_KEY);
    localStorage.removeItem(LOGS_STORAGE_KEY);
    localStorage.removeItem(UNIT_STORAGE_KEY);
    localStorage.removeItem(DEFAULT_SETS_STORAGE_KEY);
  } catch {}
}

export function upsertLogInArray(logs: WorkoutLog[], entry: WorkoutLog): WorkoutLog[] {
  const idx = logs.findIndex(
    (l) => l.log_date === entry.log_date && l.exercise_key === entry.exercise_key
  );
  if (idx >= 0) {
    const copy = [...logs];
    copy[idx] = { ...copy[idx], ...entry, updated_at: new Date().toISOString() };
    return copy;
  }
  return [{ ...entry, updated_at: new Date().toISOString() }, ...logs];
}

export function removeLogInArray(logs: WorkoutLog[], logDate: string, exerciseKey: string): WorkoutLog[] {
  return logs.filter((l) => !(l.log_date === logDate && l.exercise_key === exerciseKey));
}

export function getLogForDate(logs: WorkoutLog[], logDate: string, exerciseKey: string): WorkoutLog | null {
  return logs.find((l) => l.log_date === logDate && l.exercise_key === exerciseKey) ?? null;
}

export function getLastLog(logs: WorkoutLog[], exerciseKey: string, beforeDate?: string): WorkoutLog | null {
  const matches = logs
    .filter((l) => l.exercise_key === exerciseKey && (!beforeDate || l.log_date <= beforeDate))
    .sort((a, b) => (a.log_date < b.log_date ? 1 : a.log_date > b.log_date ? -1 : 0));
  return matches[0] ?? null;
}

export function getExerciseHistory(logs: WorkoutLog[], exerciseKey: string, limit = 12): WorkoutLog[] {
  return logs
    .filter((l) => l.exercise_key === exerciseKey)
    .sort((a, b) => (a.log_date < b.log_date ? 1 : a.log_date > b.log_date ? -1 : 0))
    .slice(0, limit);
}

/** Pull plan + logs from Supabase; on a brand-new cloud account, push local starter data once. */
export async function syncDownFromSupabase(
  userId: string,
  local: LocalTrackerState
): Promise<LocalTrackerState> {
  const supabase = getSupabase();
  if (!supabase) return local;

  const [planRes, logsRes] = await Promise.all([
    supabase.from('user_plans').select('unit, default_sets, days').eq('user_id', userId).maybeSingle(),
    supabase
      .from('workout_logs')
      .select('id, log_date, day_key, exercise_key, exercise_name, weight, sets, reps, unit, updated_at')
      .eq('user_id', userId)
      .order('log_date', { ascending: false })
      .limit(1000),
  ]);

  let nextPlan = local.plan;
  let nextUnit = local.unit;
  let nextDefaultSets = clampSets(local.defaultSets);
  let nextLogs = local.logs;

  if (!planRes.error && planRes.data?.days) {
    nextPlan = planRes.data.days as WeekPlan;
    nextUnit = planRes.data.unit === 'lb' ? 'lb' : 'kg';
    nextDefaultSets = clampSets(planRes.data.default_sets ?? 2);
  } else if (!planRes.error && !planRes.data) {
    await supabase.from('user_plans').upsert(
      {
        user_id: userId,
        unit: local.unit,
        default_sets: nextDefaultSets,
        days: local.plan,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  }

  if (!logsRes.error && logsRes.data) {
    if (logsRes.data.length > 0) {
      nextLogs = logsRes.data.map((r) => ({
        id: r.id as string,
        log_date: r.log_date as string,
        day_key: r.day_key as DayKey,
        exercise_key: r.exercise_key as string,
        exercise_name: r.exercise_name as string,
        weight: Number(r.weight),
        sets: Number(r.sets),
        reps: Number(r.reps),
        unit: r.unit === 'lb' ? 'lb' : 'kg',
        updated_at: r.updated_at as string | undefined,
      }));
    } else if (local.logs.length > 0) {
      const payload = local.logs.map((l) => ({
        user_id: userId,
        log_date: l.log_date,
        day_key: l.day_key,
        exercise_key: l.exercise_key,
        exercise_name: l.exercise_name,
        weight: l.weight,
        sets: l.sets,
        reps: l.reps,
        unit: l.unit,
        updated_at: new Date().toISOString(),
      }));
      await supabase
        .from('workout_logs')
        .upsert(payload, { onConflict: 'user_id,log_date,exercise_key' });
    }
  }

  saveLocalPlan(nextPlan, nextUnit, nextDefaultSets);
  saveLocalLogs(nextLogs);
  return { plan: nextPlan, unit: nextUnit, defaultSets: nextDefaultSets, logs: nextLogs };
}

export async function pushPlanToSupabase(
  userId: string,
  plan: WeekPlan,
  unit: WeightUnit,
  defaultSets = 2
) {
  const supabase = getSupabase();
  if (!supabase) return { error: null };
  const { error } = await supabase.from('user_plans').upsert(
    {
      user_id: userId,
      unit,
      default_sets: clampSets(defaultSets),
      days: plan,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  return { error };
}

export async function pushLogToSupabase(userId: string, entry: WorkoutLog) {
  const supabase = getSupabase();
  if (!supabase) return { error: null };
  const { error } = await supabase.from('workout_logs').upsert(
    {
      user_id: userId,
      log_date: entry.log_date,
      day_key: entry.day_key,
      exercise_key: entry.exercise_key,
      exercise_name: entry.exercise_name,
      weight: entry.weight,
      sets: entry.sets,
      reps: entry.reps,
      unit: entry.unit,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,log_date,exercise_key' }
  );
  return { error };
}

export async function deleteLogFromSupabase(userId: string, logDate: string, exerciseKey: string) {
  const supabase = getSupabase();
  if (!supabase) return { error: null };
  const { error } = await supabase
    .from('workout_logs')
    .delete()
    .eq('user_id', userId)
    .eq('log_date', logDate)
    .eq('exercise_key', exerciseKey);
  return { error };
}
