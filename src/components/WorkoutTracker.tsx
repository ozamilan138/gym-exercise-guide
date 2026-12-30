'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  History,
  Pencil,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Cloud,
} from 'lucide-react';
import {
  ALL_TRACKABLE_EXERCISES,
  DAYS_META,
  buildDefaultPlan,
  findExerciseByPlanned,
  formatReadableDate,
  getDayKeyForDate,
  getTodayISO,
  makeCustomKey,
  shiftISO,
  type DayKey,
  type PlannedExercise,
  type WeekPlan,
  type WeightUnit,
  type WorkoutLog,
} from '@/data/defaultSplit';
import type { ExerciseItem } from '@/data/exercises';
import { getThumbnailUrl } from '@/lib/thumbnails';
import { getSupabase } from '@/lib/supabase';
import {
  clearLocalState,
  getExerciseHistory,
  getLastLog,
  getLogForDate,
  pushLogToSupabase,
  pushPlanToSupabase,
  removeLogInArray,
  saveLocalLogs,
  saveLocalPlan,
  syncDownFromSupabase,
  upsertLogInArray,
  deleteLogFromSupabase,
} from '@/lib/trackerStore';
import AuthDialog from '@/components/AuthDialog';

interface WorkoutTrackerProps {
  onOpenExercise: (exercise: ExerciseItem) => void;
}

interface RowDraft {
  weight: string;
  sets: string;
  reps: string;
}

export default function WorkoutTracker({ onOpenExercise }: WorkoutTrackerProps) {
  const [plan, setPlan] = useState<WeekPlan>(() => buildDefaultPlan());
  const [unit, setUnit] = useState<WeightUnit>('kg');
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
  const [activeDay, setActiveDay] = useState<DayKey>(() => getDayKeyForDate(getTodayISO()));
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [showAllHistory, setShowAllHistory] = useState(false);

  // Add-exercise controls (edit mode)
  const [pickId, setPickId] = useState<string>(ALL_TRACKABLE_EXERCISES[0]?.id ?? '');
  const [customName, setCustomName] = useState('');

  // Auth / sync state
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pendingActionRef = useRef<((uid: string, latestLogs: WorkoutLog[]) => Promise<void>) | null>(null);

  const requireAuth = (
    reason: string,
    action?: (uid: string, latestLogs: WorkoutLog[]) => Promise<void>
  ): boolean => {
    if (userId) return true;
    pendingActionRef.current = action ?? null;
    setAuthReason(reason);
    setAuthOpen(true);
    return false;
  };

  // Load synced state only when authenticated; signed-out visitors see default starter split.
  useEffect(() => {
    setHydrated(true);
    const supabase = getSupabase();
    if (!supabase) return;

    let active = true;
    const handleSession = async (uid: string | null, email: string | null) => {
      if (!active) return;
      setUserId(uid);
      setUserEmail(email);
      if (uid) {
        setSyncing(true);
        setSaveError(null);
        try {
          const synced = await syncDownFromSupabase(uid, {
            plan: buildDefaultPlan(),
            unit: 'kg',
            logs: [],
          });
          if (!active) return;
          setPlan(synced.plan);
          setUnit(synced.unit);
          setLogs(synced.logs);

          const pending = pendingActionRef.current;
          pendingActionRef.current = null;
          if (pending) {
            await pending(uid, synced.logs);
          }
        } finally {
          if (active) setSyncing(false);
        }
      } else {
        setPlan(buildDefaultPlan());
        setUnit('kg');
        setLogs([]);
        setDrafts({});
        setEditing(false);
        clearLocalState();
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      const s = data.session;
      handleSession(s?.user?.id ?? null, s?.user?.email ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      handleSession(session?.user?.id ?? null, session?.user?.email ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const dayPlan = plan[activeDay];

  // Clear stale drafts when switching date or day so pre-fill uses latest logs
  useEffect(() => {
    setDrafts({});
  }, [selectedDate, activeDay]);

  const getDraft = (item: PlannedExercise): RowDraft => {
    if (drafts[item.id]) return drafts[item.id];
    const todayEntry = getLogForDate(logs, selectedDate, item.id);
    if (todayEntry) {
      return {
        weight: String(todayEntry.weight),
        sets: String(todayEntry.sets),
        reps: String(todayEntry.reps),
      };
    }
    const prev = getLastLog(logs, item.id, selectedDate);
    if (prev) {
      return {
        weight: String(prev.weight),
        sets: String(prev.sets),
        reps: String(prev.reps),
      };
    }
    return { weight: '', sets: '3', reps: '10' };
  };

  const updateDraft = (id: string, field: keyof RowDraft, value: string, base: RowDraft) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? base), [field]: value },
    }));
  };

  const persistPlan = async (nextPlan: WeekPlan, nextUnit: WeightUnit) => {
    if (!requireAuth('Sign in or create an account to save your workout plan.')) return;
    setPlan(nextPlan);
    setUnit(nextUnit);
    saveLocalPlan(nextPlan, nextUnit);
    setSyncing(true);
    setSaveError(null);
    const { error } = await pushPlanToSupabase(userId!, nextPlan, nextUnit);
    setSyncing(false);
    if (error) setSaveError('Could not save your plan. Please try again.');
  };

  const commitLog = async (uid: string, currentLogs: WorkoutLog[], entry: WorkoutLog) => {
    setSyncing(true);
    setSaveError(null);
    const { error } = await pushLogToSupabase(uid, entry);
    setSyncing(false);
    if (error) {
      setSaveError('Could not save this workout. Please try again.');
      return;
    }
    const nextLogs = upsertLogInArray(currentLogs, entry);
    setLogs(nextLogs);
    saveLocalLogs(nextLogs);
    setDrafts((prev) => {
      const copy = { ...prev };
      delete copy[entry.exercise_key];
      return copy;
    });
  };

  const handleSaveRow = async (item: PlannedExercise) => {
    const d = getDraft(item);
    const weight = Math.max(0, Number(d.weight || 0));
    const sets = Math.min(50, Math.max(1, Math.round(Number(d.sets || 3))));
    const reps = Math.min(500, Math.max(1, Math.round(Number(d.reps || 10))));

    const entry: WorkoutLog = {
      log_date: selectedDate,
      day_key: activeDay,
      exercise_key: item.id,
      exercise_name: item.name,
      weight,
      sets,
      reps,
      unit,
    };

    if (
      !requireAuth('Sign in or create an account to save your workout.', async (uid, latestLogs) => {
        await commitLog(uid, latestLogs, entry);
      })
    ) {
      return;
    }

    await commitLog(userId!, logs, entry);
  };

  const handleDeleteTodayLog = async (exerciseKey: string) => {
    if (!requireAuth('Sign in or create an account to edit saved workouts.')) return;
    setSyncing(true);
    const { error } = await deleteLogFromSupabase(userId!, selectedDate, exerciseKey);
    setSyncing(false);
    if (error) {
      setSaveError('Could not remove entry. Please try again.');
      return;
    }
    const nextLogs = removeLogInArray(logs, selectedDate, exerciseKey);
    setLogs(nextLogs);
    saveLocalLogs(nextLogs);
  };

  const handleDateShift = (delta: number) => {
    const nextDate = shiftISO(selectedDate, delta);
    setSelectedDate(nextDate);
    setActiveDay(getDayKeyForDate(nextDate));
  };

  const handleDayPick = (day: DayKey) => {
    setActiveDay(day);
  };

  const handleUnitToggle = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    persistPlan(plan, nextUnit);
  };

  const handleAddLibraryExercise = () => {
    const ex = ALL_TRACKABLE_EXERCISES.find((e) => e.id === pickId);
    if (!ex) return;
    if (dayPlan.items.some((i) => i.id === ex.id)) return;
    const item: PlannedExercise = {
      id: ex.id,
      exerciseId: ex.id,
      clipId: ex.clipId,
      name: ex.name,
      label: ex.area === 'Forearms' ? 'Forearm' : ex.group.charAt(0).toUpperCase() + ex.group.slice(1),
    };
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, items: [...dayPlan.items, item] },
    };
    persistPlan(nextPlan, unit);
  };

  const handleAddCustomExercise = () => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const item: PlannedExercise = {
      id: makeCustomKey(trimmed),
      exerciseId: null,
      clipId: null,
      name: trimmed,
      label: 'Custom',
    };
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, items: [...dayPlan.items, item] },
    };
    setCustomName('');
    persistPlan(nextPlan, unit);
  };

  const handleRemoveItem = (id: string) => {
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, items: dayPlan.items.filter((i) => i.id !== id) },
    };
    persistPlan(nextPlan, unit);
  };

  const handleMoveItem = (idx: number, delta: number) => {
    const target = idx + delta;
    if (target < 0 || target >= dayPlan.items.length) return;
    const nextItems = [...dayPlan.items];
    const [moved] = nextItems.splice(idx, 1);
    nextItems.splice(target, 0, moved);
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, items: nextItems },
    };
    persistPlan(nextPlan, unit);
  };

  const handleFocusChange = (focus: string) => {
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, focus },
    };
    persistPlan(nextPlan, unit);
  };

  const handleResetDefault = () => {
    persistPlan(buildDefaultPlan(), unit);
  };

  const completedCount = useMemo(() => {
    return dayPlan.items.filter((item) => Boolean(getLogForDate(logs, selectedDate, item.id))).length;
  }, [dayPlan.items, logs, selectedDate]);

  const recentDates = useMemo(() => {
    const byDate = new Map<string, WorkoutLog[]>();
    for (const l of logs) {
      const list = byDate.get(l.log_date) ?? [];
      list.push(l);
      byDate.set(l.log_date, list);
    }
    return Array.from(byDate.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 14);
  }, [logs]);

  const dayMeta = DAYS_META.find((d) => d.key === activeDay)!;

  return (
    <section className="max-w-[980px] mx-auto px-4 sm:px-6 pt-8 pb-20">
      {/* Top toolbar: Date + Unit + Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => handleDateShift(-1)}
            aria-label="Previous day"
            className="w-8 h-8 rounded-full grid place-items-center text-[var(--text-secondary)] hover:text-[var(--text)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2.5 text-xs sm:text-sm font-semibold min-w-[100px] text-center">
            {hydrated ? formatReadableDate(selectedDate) : 'Today'}
          </span>
          <button
            type="button"
            onClick={() => handleDateShift(1)}
            aria-label="Next day"
            className="w-8 h-8 rounded-full grid place-items-center text-[var(--text-secondary)] hover:text-[var(--text)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium">
            {(['kg', 'lb'] as WeightUnit[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => handleUnitToggle(u)}
                className={`px-2.5 h-7 rounded-full transition ${
                  unit === u ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                {u}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              pendingActionRef.current = null;
              setAuthReason(null);
              setAuthOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition"
          >
            {userId ? (
              <>
                <span className={`w-1.5 h-1.5 rounded-full ${syncing ? 'bg-[var(--support)] animate-pulse' : 'bg-[var(--good)]'}`} />
                <Cloud className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{syncing ? 'Syncing…' : 'Synced'}</span>
              </>
            ) : (
              <>
                <Cloud className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>Sign in</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Day selector pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2 mb-5">
        {DAYS_META.map((d) => {
          const isActive = d.key === activeDay;
          return (
            <button
              key={d.key}
              type="button"
              onClick={() => handleDayPick(d.key)}
              className={`relative h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-[var(--bg)]' : 'text-[var(--text-secondary)] hover:text-[var(--text)] bg-[var(--surface)] border border-[var(--border)]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="activeDayPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[var(--text)]"
                />
              )}
              <span className="relative z-10">{d.short}</span>
            </button>
          );
        })}
      </div>

      {/* Selected day heading + Edit toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-[var(--border)]">
        <div className="min-w-0">
          {editing ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xl font-bold">{dayMeta.label} —</span>
              <input
                type="text"
                value={dayPlan.focus}
                onChange={(e) => handleFocusChange(e.target.value)}
                aria-label="Day focus"
                className="h-9 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          ) : (
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {dayMeta.label}{' '}
              <span className="text-[var(--accent)]">{dayPlan.focus}</span>
            </h1>
          )}
          {dayPlan.items.length > 0 && !editing && (
            <p className="mt-1 text-xs font-mono-ui text-[var(--text-muted)]">
              {completedCount} / {dayPlan.items.length} logged · {selectedDate}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllHistory((v) => !v)}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs font-medium transition ${
              showAllHistory
                ? 'border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!editing && !requireAuth('Sign in or create an account to edit and save your workout plan.')) {
                return;
              }
              setEditing((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-xs font-medium transition ${
              editing
                ? 'border-[var(--border-glow)] bg-[var(--accent)] text-white'
                : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>{editing ? 'Done' : 'Edit day'}</span>
          </button>
        </div>
      </div>

      {saveError && (
        <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-[var(--bad)]/40 bg-[var(--bad-soft)] text-xs text-[var(--bad)]">
          {saveError}
        </div>
      )}

      {/* Optional compact recent history view */}
      {showAllHistory && (
        <div className="mb-5 p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Recent workouts
            </span>
            <button
              type="button"
              onClick={() => setShowAllHistory(false)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              Close
            </button>
          </div>
          {recentDates.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No workouts logged yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {recentDates.map(([date, entries]) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => {
                    setSelectedDate(date);
                    setActiveDay(getDayKeyForDate(date));
                    setShowAllHistory(false);
                  }}
                  className="w-full text-left p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] transition"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {formatReadableDate(date)} ({date})
                    </span>
                    <span className="font-mono-ui text-[11px] text-[var(--accent-text)]">
                      {entries.length} logged
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {entries.map((e) => `${e.exercise_name} (${e.weight}${e.unit})`).join(' · ')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Exercise rows */}
      {dayPlan.items.length === 0 && !editing ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-base font-medium mb-2">Rest day</p>
          <p className="text-sm text-[var(--text-secondary)] mb-4">
            Tap Edit day to add exercises for {dayMeta.label}.
          </p>
          <button
            type="button"
            onClick={() => {
              if (!requireAuth('Sign in or create an account to edit and save your workout plan.')) return;
              setEditing(true);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--accent)] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add exercise</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {dayPlan.items.map((item, idx) => {
            const savedToday = getLogForDate(logs, selectedDate, item.id);
            const prevLog = getLastLog(logs, item.id, selectedDate);
            const draft = getDraft(item);
            const isDirty = Boolean(drafts[item.id]);
            const isSaved = Boolean(savedToday) && !isDirty;
            const historyOpen = Boolean(expandedHistory[item.id]);
            const linkedExercise = findExerciseByPlanned(item);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-3.5 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  {/* Left: 3D thumbnail + name */}
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {item.clipId ? (
                      <button
                        type="button"
                        onClick={() => linkedExercise && onOpenExercise(linkedExercise)}
                        aria-label={`Open 3D guide for ${item.name}`}
                        className="w-14 h-11 rounded-lg overflow-hidden stage-surface border border-[var(--border)] shrink-0 hover:border-[var(--border-glow)] transition"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getThumbnailUrl(item.clipId, 'male')}
                          alt={item.name}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </button>
                    ) : (
                      <div className="w-14 h-11 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] grid place-items-center text-[10px] font-mono-ui text-[var(--text-muted)] shrink-0">
                        CUSTOM
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => linkedExercise && onOpenExercise(linkedExercise)}
                          className={`text-sm font-semibold truncate text-left ${
                            linkedExercise ? 'hover:text-[var(--accent-text)]' : ''
                          }`}
                        >
                          {item.name}
                        </button>
                        <span className="hidden md:inline px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--accent-soft)] text-[var(--accent-text)] shrink-0">
                          {item.label}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] font-mono-ui mt-0.5">
                        {savedToday
                          ? `Saved: ${savedToday.weight} ${savedToday.unit} · ${savedToday.sets}×${savedToday.reps}`
                          : prevLog
                            ? `Last: ${prevLog.weight} ${prevLog.unit} · ${prevLog.sets}×${prevLog.reps}`
                            : 'Not logged yet'}
                      </div>
                    </div>
                  </div>

                  {/* Right: Edit controls OR inline Weight / Sets / Reps logger */}
                  {editing ? (
                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => handleMoveItem(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Move up"
                        className="w-8 h-8 rounded-lg border border-[var(--border)] grid place-items-center text-[var(--text-secondary)] disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveItem(idx, 1)}
                        disabled={idx === dayPlan.items.length - 1}
                        aria-label="Move down"
                        className="w-8 h-8 rounded-lg border border-[var(--border)] grid place-items-center text-[var(--text-secondary)] disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="w-8 h-8 rounded-lg border border-[var(--border)] grid place-items-center text-[var(--bad)] hover:bg-[var(--bad-soft)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-end gap-2">
                      <label className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">
                          {unit}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          value={draft.weight}
                          placeholder="0"
                          onChange={(e) => updateDraft(item.id, 'weight', e.target.value, draft)}
                          aria-label={`${item.name} weight`}
                          className="no-spin w-[70px] h-9 px-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-semibold text-center text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </label>

                      <label className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">
                          Sets
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={draft.sets}
                          onChange={(e) => updateDraft(item.id, 'sets', e.target.value, draft)}
                          aria-label={`${item.name} sets`}
                          className="no-spin w-[54px] h-9 px-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-semibold text-center text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </label>

                      <label className="flex flex-col gap-0.5">
                        <span className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">
                          Reps
                        </span>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={draft.reps}
                          onChange={(e) => updateDraft(item.id, 'reps', e.target.value, draft)}
                          aria-label={`${item.name} reps`}
                          className="no-spin w-[54px] h-9 px-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-sm font-semibold text-center text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => handleSaveRow(item)}
                        aria-label={`Save ${item.name}`}
                        className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1 transition shrink-0 ${
                          isSaved
                            ? 'bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)]/40'
                            : 'bg-[var(--accent)] text-white hover:opacity-90'
                        }`}
                      >
                        {isSaved ? <Check className="w-4 h-4" /> : 'Save'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedHistory((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        aria-label={`History for ${item.name}`}
                        className={`w-9 h-9 rounded-xl border grid place-items-center shrink-0 transition ${
                          historyOpen
                            ? 'border-[var(--border-glow)] text-[var(--accent-text)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        <History className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Inline exercise history */}
                {historyOpen && !editing && (
                  <div className="mt-3 pt-3 border-t border-[var(--border)] space-y-1.5">
                    {getExerciseHistory(logs, item.id).length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No saved history yet.</p>
                    ) : (
                      getExerciseHistory(logs, item.id).map((h) => (
                        <div
                          key={`${h.log_date}-${h.exercise_key}`}
                          className="flex items-center justify-between text-xs font-mono-ui text-[var(--text-secondary)]"
                        >
                          <span>{h.log_date}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-[var(--text)]">
                              {h.weight} {h.unit} · {h.sets}×{h.reps}
                            </span>
                            {h.log_date === selectedDate && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTodayLog(item.id)}
                                className="text-[var(--bad)] hover:underline text-[11px]"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add exercise panel (Edit mode only) */}
      {editing && (
        <div className="mt-5 p-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] space-y-3">
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={pickId}
              onChange={(e) => setPickId(e.target.value)}
              aria-label="Choose exercise"
              className="flex-1 h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            >
              {ALL_TRACKABLE_EXERCISES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.area})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddLibraryExercise}
              className="h-10 px-4 rounded-xl bg-[var(--text)] text-[var(--bg)] text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Or type a custom exercise (e.g. Wrist curl)"
              onKeyDown={(e) => e.key === 'Enter' && handleAddCustomExercise()}
              className="flex-1 h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={handleAddCustomExercise}
              className="h-10 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] shrink-0"
            >
              Add custom
            </button>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-text)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset week to default split</span>
            </button>
          </div>
        </div>
      )}

      <AuthDialog
        open={authOpen}
        userEmail={userEmail}
        reason={authReason}
        onClose={() => {
          setAuthOpen(false);
          setAuthReason(null);
        }}
        onSignedOut={() => {
          setUserId(null);
          setUserEmail(null);
          setPlan(buildDefaultPlan());
          setUnit('kg');
          setLogs([]);
          setDrafts({});
          setEditing(false);
          clearLocalState();
        }}
      />
    </section>
  );
}
