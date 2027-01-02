'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildDefaultPlan,
  getDayKeyForDate,
  getTodayISO,
  type DailySummarySnapshot,
  type DayKey,
  type WeekPlan,
  type WeightUnit,
  type WorkoutLog,
} from '@/data/defaultSplit';
import { getSupabase } from '@/lib/supabase';
import { buildDailySummarySnapshot } from '@/lib/workoutMetrics';
import {
  clearLocalState,
  deleteDailySummaryFromSupabase,
  deleteLogFromSupabase,
  getLastLog,
  getLogForDate,
  pushDailySummaryToSupabase,
  pushLogToSupabase,
  pushPlanToSupabase,
  removeLogInArray,
  removeSummaryInArray,
  saveLocalLogs,
  saveLocalPlan,
  saveLocalSummaries,
  syncDownFromSupabase,
  upsertLogInArray,
  upsertSummaryInArray,
} from '@/lib/trackerStore';

const PENDING_LOG_KEY = 'eightgates-pending-log';

type PendingAction = (uid: string, latestLogs: WorkoutLog[]) => Promise<void>;

export type AuthMode = 'signin' | 'signup' | 'forgot' | 'recovery';

export interface TrackerController {
  userId: string | null;
  userEmail: string | null;
  plan: WeekPlan;
  unit: WeightUnit;
  defaultSets: number;
  bodyWeightKg: number | null;
  logs: WorkoutLog[];
  dailySummaries: DailySummarySnapshot[];
  syncing: boolean;
  saveError: string | null;
  authOpen: boolean;
  authMode: AuthMode;
  authReason: string | null;
  setAuthMode: (mode: AuthMode) => void;
  openAuth: (reason?: string | null, mode?: AuthMode) => void;
  closeAuth: () => void;
  requireAuth: (reason: string, action?: PendingAction) => boolean;
  handleSignedOut: () => void;
  savePlan: (
    nextPlan: WeekPlan,
    nextUnit: WeightUnit,
    nextDefaultSets?: number,
    nextBodyWeightKg?: number | null
  ) => Promise<void>;
  saveLog: (input: {
    logDate?: string;
    dayKey?: DayKey;
    exerciseKey: string;
    exerciseName: string;
    weight: number;
    sets: number;
    reps: number;
  }) => Promise<boolean>;
  deleteLog: (logDate: string, exerciseKey: string) => Promise<void>;
  getTodayLog: (exerciseKey: string, date?: string) => WorkoutLog | null;
  getPreviousLog: (exerciseKey: string, beforeDate?: string) => WorkoutLog | null;
}

export function useTracker(): TrackerController {
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [plan, setPlan] = useState<WeekPlan>(() => buildDefaultPlan());
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [defaultSets, setDefaultSets] = useState<number>(2);
  const [bodyWeightKg, setBodyWeightKg] = useState<number | null>(null);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [dailySummaries, setDailySummaries] = useState<DailySummarySnapshot[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [authReason, setAuthReason] = useState<string | null>(null);

  const pendingActionRef = useRef<PendingAction | null>(null);

  const resetLocalView = useCallback(() => {
    setUserId(null);
    setUserEmail(null);
    setPlan(buildDefaultPlan());
    setUnit('kg');
    setDefaultSets(2);
    setBodyWeightKg(null);
    setLogs([]);
    setDailySummaries([]);
    setSaveError(null);
    clearLocalState();
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;
    const handleSession = async (uid: string | null, email: string | null) => {
      if (!active) return;
      if (!uid) {
        resetLocalView();
        return;
      }

      setUserId(uid);
      setUserEmail(email);
      setSyncing(true);
      setSaveError(null);
      try {
        const synced = await syncDownFromSupabase(uid, {
          plan: buildDefaultPlan(),
          unit: 'kg',
          defaultSets: 2,
          bodyWeightKg: null,
          logs: [],
          summaries: [],
        });
        if (!active) return;
        setPlan(synced.plan);
        setUnit(synced.unit);
        setDefaultSets(synced.defaultSets);
        setBodyWeightKg(synced.bodyWeightKg);
        setLogs(synced.logs);
        setDailySummaries(synced.summaries);

        const pending = pendingActionRef.current;
        pendingActionRef.current = null;
        if (pending) {
          await pending(uid, synced.logs);
        }

        // Also replay a pending workout save captured right before clicking a Magic Link email.
        try {
          const rawPending = sessionStorage.getItem(PENDING_LOG_KEY);
          if (rawPending) {
            sessionStorage.removeItem(PENDING_LOG_KEY);
            const savedEntry = JSON.parse(rawPending) as WorkoutLog;
            const { error } = await pushLogToSupabase(uid, savedEntry);
            if (!error && active) {
              const merged = upsertLogInArray(synced.logs, savedEntry);
              setLogs(merged);
              saveLocalLogs(merged);
            }
          }
        } catch {}

        // Strip #access_token=... from the visible address bar after Supabase reads the session.
        if (typeof window !== 'undefined' && window.location.hash.includes('access_token=')) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } finally {
        if (active) setSyncing(false);
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      const s = data.session;
      handleSession(s?.user?.id ?? null, s?.user?.email ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setAuthMode('recovery');
        setAuthReason(null);
        setAuthOpen(true);
      }
      handleSession(session?.user?.id ?? null, session?.user?.email ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [resetLocalView]);

  const openAuth = useCallback((reason: string | null = null, mode: AuthMode = 'signin') => {
    pendingActionRef.current = null;
    setAuthMode(mode);
    setAuthReason(reason);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    setAuthReason(null);
    setAuthMode('signin');
  }, []);

  const requireAuth = useCallback(
    (reason: string, action?: PendingAction) => {
      if (userId) return true;
      pendingActionRef.current = action ?? null;
      setAuthMode('signin');
      setAuthReason(reason);
      setAuthOpen(true);
      return false;
    },
    [userId]
  );

  const persistDailySnapshot = useCallback(
    async (
      uid: string,
      logDate: string,
      nextLogs: WorkoutLog[],
      currentPlan: WeekPlan,
      currentUnit: WeightUnit,
      currentBodyWeightKg: number | null,
      existingSummaries: DailySummarySnapshot[]
    ) => {
      const dateEntries = nextLogs.filter((l) => l.log_date === logDate);
      if (dateEntries.length === 0) {
        const nextSummaries = removeSummaryInArray(existingSummaries, logDate);
        setDailySummaries(nextSummaries);
        saveLocalSummaries(nextSummaries);
        await deleteDailySummaryFromSupabase(uid, logDate);
        return;
      }

      const dayKey = getDayKeyForDate(logDate);
      const existing = existingSummaries.find((s) => s.log_date === logDate);
      const snapBodyWeight =
        logDate < getTodayISO() && existing?.body_weight_kg != null
          ? existing.body_weight_kg
          : currentBodyWeightKg;
      const snapshot = buildDailySummarySnapshot(
        logDate,
        dayKey,
        currentPlan[dayKey],
        dateEntries,
        currentUnit,
        snapBodyWeight
      );
      const nextSummaries = upsertSummaryInArray(existingSummaries, snapshot);
      setDailySummaries(nextSummaries);
      saveLocalSummaries(nextSummaries);
      await pushDailySummaryToSupabase(uid, snapshot);
    },
    []
  );

  const commitLog = useCallback(
    async (uid: string, currentLogs: WorkoutLog[], entry: WorkoutLog) => {
      setSyncing(true);
      setSaveError(null);
      const { error } = await pushLogToSupabase(uid, entry);
      setSyncing(false);
      if (error) {
        setSaveError('Could not save this workout. Please try again.');
        return false;
      }
      const nextLogs = upsertLogInArray(currentLogs, entry);
      setLogs(nextLogs);
      saveLocalLogs(nextLogs);
      void persistDailySnapshot(
        uid,
        entry.log_date,
        nextLogs,
        plan,
        unit,
        bodyWeightKg,
        dailySummaries
      );
      return true;
    },
    [bodyWeightKg, dailySummaries, persistDailySnapshot, plan, unit]
  );

  const savePlan = useCallback(
    async (
      nextPlan: WeekPlan,
      nextUnit: WeightUnit,
      nextDefaultSets?: number,
      nextBodyWeightKg?: number | null
    ) => {
      if (!requireAuth('Sign in with your email to save your workout plan.')) return;
      const setsToSave = Math.min(10, Math.max(1, Math.round(nextDefaultSets ?? defaultSets)));
      const bwToSave = nextBodyWeightKg === undefined ? bodyWeightKg : nextBodyWeightKg;
      const cleanBw =
        bwToSave !== null && Number.isFinite(bwToSave) && bwToSave >= 20 && bwToSave <= 350
          ? Math.round(bwToSave * 10) / 10
          : null;
      setPlan(nextPlan);
      setUnit(nextUnit);
      setDefaultSets(setsToSave);
      setBodyWeightKg(cleanBw);
      saveLocalPlan(nextPlan, nextUnit, setsToSave, cleanBw);
      setSyncing(true);
      setSaveError(null);
      const { error } = await pushPlanToSupabase(userId!, nextPlan, nextUnit, setsToSave, cleanBw);
      setSyncing(false);
      if (error) {
        setSaveError('Could not save your plan. Please try again.');
        return;
      }
      const todayISO = getTodayISO();
      if (logs.some((l) => l.log_date === todayISO)) {
        void persistDailySnapshot(userId!, todayISO, logs, nextPlan, nextUnit, cleanBw, dailySummaries);
      }
    },
    [bodyWeightKg, dailySummaries, defaultSets, logs, persistDailySnapshot, requireAuth, userId]
  );

  const saveLog = useCallback(
    async (input: {
      logDate?: string;
      dayKey?: DayKey;
      exerciseKey: string;
      exerciseName: string;
      weight: number;
      sets: number;
      reps: number;
    }): Promise<boolean> => {
      const logDate = input.logDate ?? getTodayISO();
      const entry: WorkoutLog = {
        log_date: logDate,
        day_key: input.dayKey ?? getDayKeyForDate(logDate),
        exercise_key: input.exerciseKey,
        exercise_name: input.exerciseName,
        weight: Math.max(0, input.weight),
        sets: Math.min(50, Math.max(1, Math.round(input.sets))),
        reps: Math.min(500, Math.max(1, Math.round(input.reps))),
        unit,
      };

      if (!userId) {
        try {
          sessionStorage.setItem(PENDING_LOG_KEY, JSON.stringify(entry));
        } catch {}
      }

      if (
        !requireAuth('Sign in with your email to save this workout.', async (uid, latestLogs) => {
          try {
            sessionStorage.removeItem(PENDING_LOG_KEY);
          } catch {}
          await commitLog(uid, latestLogs, entry);
        })
      ) {
        return false;
      }

      return commitLog(userId!, logs, entry);
    },
    [commitLog, logs, requireAuth, unit, userId]
  );

  const deleteLog = useCallback(
    async (logDate: string, exerciseKey: string) => {
      if (!requireAuth('Sign in with your email to edit saved workouts.')) return;
      setSyncing(true);
      const { error } = await deleteLogFromSupabase(userId!, logDate, exerciseKey);
      setSyncing(false);
      if (error) {
        setSaveError('Could not remove entry. Please try again.');
        return;
      }
      const nextLogs = removeLogInArray(logs, logDate, exerciseKey);
      setLogs(nextLogs);
      saveLocalLogs(nextLogs);
      void persistDailySnapshot(
        userId!,
        logDate,
        nextLogs,
        plan,
        unit,
        bodyWeightKg,
        dailySummaries
      );
    },
    [bodyWeightKg, dailySummaries, logs, persistDailySnapshot, plan, requireAuth, unit, userId]
  );

  const getTodayLog = useCallback(
    (exerciseKey: string, date?: string) => getLogForDate(logs, date ?? getTodayISO(), exerciseKey),
    [logs]
  );

  const getPreviousLog = useCallback(
    (exerciseKey: string, beforeDate?: string) => getLastLog(logs, exerciseKey, beforeDate ?? getTodayISO()),
    [logs]
  );

  return {
    userId,
    userEmail,
    plan,
    unit,
    defaultSets,
    bodyWeightKg,
    logs,
    dailySummaries,
    syncing,
    saveError,
    authOpen,
    authMode,
    authReason,
    setAuthMode,
    openAuth,
    closeAuth,
    requireAuth,
    handleSignedOut: resetLocalView,
    savePlan,
    saveLog,
    deleteLog,
    getTodayLog,
    getPreviousLog,
  };
}
