'use client';

import { useEffect, useMemo, useState } from 'react';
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
  Calendar,
  Sparkles,
  BarChart3,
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
import { getExerciseHistory } from '@/lib/trackerStore';
import {
  fetchAiCoachSuggestion,
  formatWeight,
  getLocalCoachSuggestion,
  getShortDate,
  type CoachSuggestion,
} from '@/lib/coach';
import {
  decodeTreadmill,
  encodeTreadmill,
  formatMinutes,
  formatWorkoutLog,
  getExerciseLogConfig,
} from '@/lib/exerciseLogConfig';
import { estimate1RM } from '@/lib/workoutMetrics';
import type { TrackerController } from '@/hooks/useTracker';
import WorkoutCalendar from '@/components/WorkoutCalendar';
import DailySummaryPopup from '@/components/DailySummaryPopup';
import CaliTrackerPanel from '@/components/CaliTrackerPanel';
import NumberStepper from '@/components/NumberStepper';
import type { CaliState } from '@/lib/caliCoach';

interface WorkoutTrackerProps {
  tracker: TrackerController;
  caliState: CaliState;
  initialMode?: 'gym' | 'calisthenics';
  onSetCaliFocus: (skillId: string) => void;
  onSaveCaliLog: (skillId: string, date: string, sets: number, value: number) => void;
  onDeleteCaliLog: (logId: string) => void;
  onOpenExercise: (exercise: ExerciseItem) => void;
  onOpenProfile?: () => void;
}

interface RowDraft {
  weight: string;
  sets: string;
  reps: string;
}

export default function WorkoutTracker({
  tracker,
  caliState,
  initialMode = 'gym',
  onSetCaliFocus,
  onSaveCaliLog,
  onDeleteCaliLog,
  onOpenExercise,
  onOpenProfile,
}: WorkoutTrackerProps) {
  const {
    userId,
    plan,
    unit,
    defaultSets,
    logs,
    dailySummaries,
    syncing,
    saveError,
    openAuth,
    requireAuth,
    savePlan,
    saveLog,
    deleteLog,
    getTodayLog,
  } = tracker;

  const [trackerMode, setTrackerMode] = useState<'gym' | 'calisthenics'>(initialMode);
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
  const [activeDay, setActiveDay] = useState<DayKey>(() => getDayKeyForDate(getTodayISO()));
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [mobileCalOpen, setMobileCalOpen] = useState(false);
  const [popupOpen, setPopupOpen] = useState(() => initialMode === 'gym');
  const [aiSuggestions, setAiSuggestions] = useState<Record<string, CoachSuggestion>>({});
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);

  const [pickId, setPickId] = useState<string>(ALL_TRACKABLE_EXERCISES[0]?.id ?? '');
  const [customName, setCustomName] = useState('');

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    setTrackerMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!userId) setEditing(false);
  }, [userId]);

  const dayPlan = plan[activeDay];

  useEffect(() => {
    setDrafts({});
  }, [selectedDate, activeDay]);

  const getPriorLogs = (exerciseKey: string): WorkoutLog[] => {
    return logs
      .filter((l) => l.exercise_key === exerciseKey && l.log_date < selectedDate)
      .sort((a, b) => (a.log_date < b.log_date ? 1 : a.log_date > b.log_date ? -1 : 0))
      .slice(0, 6);
  };

  const getDraft = (item: PlannedExercise): RowDraft => {
    if (drafts[item.id]) return drafts[item.id];
    const cfg = getExerciseLogConfig(item.id, item.name);
    const todayEntry = getTodayLog(item.id, selectedDate);
    if (todayEntry) {
      if (cfg.mode === 'cardio_run') {
        const t = decodeTreadmill(todayEntry);
        return { weight: String(t.minutes), sets: String(t.inclinePct), reps: String(t.speedKmh) };
      }
      return {
        weight:
          cfg.mode === 'time'
            ? String(todayEntry.weight > 0 ? todayEntry.weight : cfg.defaultTime)
            : cfg.mode === 'bw_reps'
              ? '0'
              : String(todayEntry.weight),
        sets: String(todayEntry.sets),
        reps: cfg.mode === 'time' ? '1' : String(todayEntry.reps),
      };
    }
    const prev = getPriorLogs(item.id)[0] ?? null;
    if (prev) {
      if (cfg.mode === 'cardio_run') {
        const t = decodeTreadmill(prev);
        return { weight: String(t.minutes), sets: String(t.inclinePct), reps: String(t.speedKmh) };
      }
      return {
        weight:
          cfg.mode === 'time'
            ? String(prev.weight > 0 ? prev.weight : cfg.defaultTime)
            : cfg.mode === 'bw_reps'
              ? '0'
              : String(prev.weight),
        sets: String(prev.sets),
        reps: cfg.mode === 'time' ? '1' : String(prev.reps),
      };
    }
    if (cfg.mode === 'cardio_run') {
      return { weight: String(cfg.defaultTime), sets: '0', reps: '7' };
    }
    if (cfg.mode === 'time') {
      const defSets = item.id === 'wu-cardio' ? 1 : defaultSets;
      return { weight: String(cfg.defaultTime), sets: String(defSets), reps: '1' };
    }
    return { weight: '0', sets: String(defaultSets), reps: String(cfg.defaultReps) };
  };

  const handleDefaultSetsChange = (nextSets: number) => {
    if (nextSets === defaultSets) return;
    setDrafts({});
    setAiSuggestions({});
    savePlan(plan, unit, nextSets);
  };

  const handleApplySuggestion = (item: PlannedExercise, suggestion: CoachSuggestion) => {
    const cfg = getExerciseLogConfig(item.id, item.name);
    if (cfg.mode === 'cardio_run') {
      const t = decodeTreadmill({
        weight: suggestion.targetWeight,
        sets: suggestion.targetSets,
        reps: suggestion.targetReps,
      });
      setDrafts((prev) => ({
        ...prev,
        [item.id]: {
          weight: String(t.minutes),
          sets: String(t.inclinePct),
          reps: String(t.speedKmh),
        },
      }));
      return;
    }
    setDrafts((prev) => ({
      ...prev,
      [item.id]: {
        weight: cfg.mode === 'bw_reps' ? '0' : String(suggestion.targetWeight),
        sets: String(suggestion.targetSets),
        reps: cfg.mode === 'time' ? '1' : String(suggestion.targetReps),
      },
    }));
  };

  const handleAskAiCoach = async (item: PlannedExercise) => {
    const prior = getPriorLogs(item.id);
    if (!prior.length) return;
    setAiLoading((prev) => ({ ...prev, [item.id]: true }));
    const res = await fetchAiCoachSuggestion(item.name, prior, unit, defaultSets);
    setAiLoading((prev) => ({ ...prev, [item.id]: false }));
    if (res) {
      setAiSuggestions((prev) => ({ ...prev, [item.id]: res }));
    }
  };

  const updateDraft = (id: string, field: keyof RowDraft, value: string, base: RowDraft) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? base), [field]: value },
    }));
  };

  const handleSaveRow = async (item: PlannedExercise) => {
    const cfg = getExerciseLogConfig(item.id, item.name);
    const d = getDraft(item);
    let weightVal: number;
    let setsVal: number;
    let repsVal: number;
    if (cfg.mode === 'cardio_run') {
      const enc = encodeTreadmill(
        Number(d.weight || cfg.defaultTime),
        Number(d.reps || 7),
        Number(d.sets || 0)
      );
      weightVal = enc.weight;
      setsVal = enc.sets;
      repsVal = enc.reps;
    } else {
      weightVal =
        cfg.mode === 'time'
          ? Math.max(0.5, Number(d.weight || cfg.defaultTime))
          : cfg.mode === 'bw_reps'
            ? 0
            : Math.max(0, Number(d.weight || 0));
      setsVal = Math.max(1, Number(d.sets || defaultSets));
      repsVal = cfg.mode === 'time' ? 1 : Math.max(1, Number(d.reps || cfg.defaultReps));
    }
    const ok = await saveLog({
      logDate: selectedDate,
      dayKey: activeDay,
      exerciseKey: item.id,
      exerciseName: item.name,
      weight: weightVal,
      sets: setsVal,
      reps: repsVal,
    });
    if (ok) {
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    }
  };

  const handleDateShift = (delta: number) => {
    const nextDate = shiftISO(selectedDate, delta);
    setSelectedDate(nextDate);
    setActiveDay(getDayKeyForDate(nextDate));
  };

  const handleSelectDate = (iso: string) => {
    setSelectedDate(iso);
    setActiveDay(getDayKeyForDate(iso));
    setMobileCalOpen(false);
    const hasPastData =
      logs.some((l) => l.log_date === iso) ||
      dailySummaries.some((s) => s.log_date === iso);
    if (hasPastData) {
      setPopupOpen(true);
    }
  };

  const handleUnitToggle = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    savePlan(plan, nextUnit);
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
    savePlan(nextPlan, unit);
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
    savePlan(nextPlan, unit);
  };

  const handleRemoveItem = (id: string) => {
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, items: dayPlan.items.filter((i) => i.id !== id) },
    };
    savePlan(nextPlan, unit);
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
    savePlan(nextPlan, unit);
  };

  const handleFocusChange = (focus: string) => {
    const nextPlan: WeekPlan = {
      ...plan,
      [activeDay]: { ...dayPlan, focus },
    };
    savePlan(nextPlan, unit);
  };

  const completedCount = useMemo(() => {
    return dayPlan.items.filter((item) => Boolean(getTodayLog(item.id, selectedDate))).length;
  }, [dayPlan.items, getTodayLog, selectedDate]);

  const progressPct = dayPlan.items.length > 0 ? Math.round((completedCount / dayPlan.items.length) * 100) : 0;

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
    <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-24 md:pb-20">
      {/* Separate Gym vs Calisthenics Tracker Switch */}
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]" role="tablist" aria-label="Tracker mode">
          {(
            [
              { id: 'gym', label: 'Gym split' },
              { id: 'calisthenics', label: 'Calisthenics' },
            ] as const
          ).map((m) => {
            const active = trackerMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTrackerMode(m.id)}
                className={`relative h-8 px-4 rounded-full text-xs font-semibold transition-colors ${
                  active ? 'text-[var(--bg)]' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activeTrackerMode"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[var(--text)]"
                  />
                )}
                <span className="relative z-10">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {trackerMode === 'calisthenics' ? (
        <CaliTrackerPanel
          caliState={caliState}
          onSetFocus={onSetCaliFocus}
          onSaveLog={onSaveCaliLog}
          onDeleteLog={onDeleteCaliLog}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-[316px_1fr] gap-6 items-start">
        {/* LEFT SIDEBAR (sticky on desktop): Calendar + Progress + Unit + Account */}
        <aside className="hidden lg:flex flex-col gap-3.5 sticky top-20">
          <WorkoutCalendar
            selectedDate={selectedDate}
            logs={logs}
            plan={plan}
            onSelectDate={handleSelectDate}
          />

          {/* Compact Day Progress Card */}
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono-ui uppercase tracking-wider text-[10.5px] text-[var(--text-muted)]">
                Day progress
              </span>
              <span className="font-mono-ui font-semibold text-[var(--text)]">
                {completedCount} / {dayPlan.items.length}
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="pt-2 border-t border-[var(--border)] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-ui uppercase tracking-wider text-[10px] text-[var(--text-muted)]">
                  Default sets
                </span>
                <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-medium">
                  {[2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleDefaultSetsChange(n)}
                      aria-label={`Default ${n} sets`}
                      className={`w-7 h-7 rounded-full transition ${
                        defaultSets === n ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-medium">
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
                    if (userId && onOpenProfile) onOpenProfile();
                    else openAuth(null);
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition"
                >
                  {userId ? (
                    <>
                      <span className={`w-1.5 h-1.5 rounded-full ${syncing ? 'bg-[var(--support)] animate-pulse' : 'bg-[var(--good)]'}`} />
                      <Cloud className="w-3.5 h-3.5" />
                      <span>{syncing ? 'Syncing…' : 'Synced'}</span>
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
          </div>
        </aside>

        {/* RIGHT MAIN COLUMN: Day heading + Pills + Exercise Logger */}
        <div className="min-w-0">
          {/* Mobile-only compact toolbar */}
          <div className="flex lg:hidden flex-wrap items-center justify-between gap-2 mb-4">
            <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-1">
              <button
                type="button"
                onClick={() => handleDateShift(-1)}
                aria-label="Previous day"
                className="w-8 h-8 rounded-full grid place-items-center text-[var(--text-secondary)]"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileCalOpen((v) => !v)}
                className="px-2 text-xs font-semibold min-w-[92px] text-center"
              >
                {hydrated ? formatReadableDate(selectedDate) : 'Today'}
              </button>
              <button
                type="button"
                onClick={() => handleDateShift(1)}
                aria-label="Next day"
                className="w-8 h-8 rounded-full grid place-items-center text-[var(--text-secondary)]"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileCalOpen((v) => !v)}
                aria-label="Toggle calendar"
                className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-medium ${
                  mobileCalOpen
                    ? 'border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </button>

              <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium">
                {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => handleUnitToggle(u)}
                    className={`px-2 h-8 rounded-full transition ${
                      unit === u ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile collapsible calendar */}
          {mobileCalOpen && (
            <div className="lg:hidden mb-4">
              <WorkoutCalendar
                selectedDate={selectedDate}
                logs={logs}
                plan={plan}
                onSelectDate={handleSelectDate}
              />
            </div>
          )}

          {/* Day Heading + Quick Date Arrows + Actions */}
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4 pb-3 border-b border-[var(--border)]">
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
              <div className="mt-1 flex items-center gap-2 text-xs font-mono-ui text-[var(--text-muted)]">
                <button
                  type="button"
                  onClick={() => handleDateShift(-1)}
                  aria-label="Previous day"
                  className="hidden lg:inline-grid w-5 h-5 rounded place-items-center hover:text-[var(--text)]"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span>
                  {hydrated ? formatReadableDate(selectedDate) : 'Today'} · {selectedDate}
                </span>
                <button
                  type="button"
                  onClick={() => handleDateShift(1)}
                  aria-label="Next day"
                  className="hidden lg:inline-grid w-5 h-5 rounded place-items-center hover:text-[var(--text)]"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPopupOpen(true)}
                aria-label="Open daily summary"
                className="inline-flex items-center gap-1.5 h-9 sm:h-8 px-3 rounded-full border border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)] text-xs font-semibold transition hover:opacity-90"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Summary</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAllHistory((v) => !v)}
                className={`inline-flex items-center gap-1.5 h-9 sm:h-8 px-3 rounded-full border text-xs font-medium transition ${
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
                  if (!editing && !requireAuth('Sign in with your email to edit and save your workout plan.')) {
                    return;
                  }
                  setEditing((v) => !v);
                }}
                className={`inline-flex items-center gap-1.5 h-9 sm:h-8 px-3 rounded-full border text-xs font-medium transition ${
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

          {/* Weekday pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 mb-4">
            {DAYS_META.map((d) => {
              const isActive = d.key === activeDay;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setActiveDay(d.key)}
                  className={`relative h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-[var(--bg)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text)] bg-[var(--surface)] border border-[var(--border)]'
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

          {saveError && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl border border-[var(--bad)]/40 bg-[var(--bad-soft)] text-xs text-[var(--bad)]">
              {saveError}
            </div>
          )}

          {showAllHistory && (
            <div className="mb-4 p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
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
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {recentDates.map(([date, entries]) => (
                    <button
                      key={date}
                      type="button"
                      onClick={() => {
                        handleSelectDate(date);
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
                        {entries.map((e) => `${e.exercise_name} (${formatWorkoutLog(e)})`).join(' · ')}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Exercise Rows */}
          {dayPlan.items.length === 0 && !editing ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
              <p className="text-base font-medium mb-2">Rest day</p>
                  <p className="text-sm text-[var(--text-secondary)] mb-4">
                    Tap Edit day to add exercises.
                  </p>
              <button
                type="button"
                onClick={() => {
                  if (!requireAuth('Sign in with your email to edit and save your workout plan.')) return;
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
                const cfg = getExerciseLogConfig(item.id, item.name);
                const savedToday = getTodayLog(item.id, selectedDate);
                const priorLogs = getPriorLogs(item.id);
                const prevLog = priorLogs[0] ?? null;
                const draft = getDraft(item);
                const isDirty = Boolean(drafts[item.id]);
                const isSaved = Boolean(savedToday) && !isDirty;
                const historyOpen = Boolean(expandedHistory[item.id]);
                const linkedExercise = findExerciseByPlanned(item);
                const coachSuggestion =
                  (cfg.mode === 'weighted_reps' ? aiSuggestions[item.id] : undefined) ??
                  getLocalCoachSuggestion(item.name, priorLogs, unit, defaultSets);
                const isAskingAi = Boolean(aiLoading[item.id]);
                const coachSummary = coachSuggestion
                  ? cfg.mode === 'cardio_run'
                    ? `${formatMinutes(coachSuggestion.targetWeight)}`
                    : cfg.mode === 'time'
                      ? `${coachSuggestion.targetSets}×${formatMinutes(coachSuggestion.targetWeight)}`
                      : cfg.mode === 'bw_reps'
                        ? `${coachSuggestion.targetSets}×${coachSuggestion.targetReps} reps`
                        : `${formatWeight(coachSuggestion.targetWeight)} ${unit} · ${coachSuggestion.targetSets}×${coachSuggestion.targetReps}`
                  : '';
                const draftDistKm =
                  cfg.mode === 'cardio_run'
                    ? Math.round((Number(draft.reps || 0) * (Number(draft.weight || 0) / 60)) * 100) / 100
                    : 0;
                const refLog = savedToday ?? prevLog;
                const est1RM =
                  cfg.mode === 'weighted_reps' && refLog && refLog.weight > 0
                    ? estimate1RM(refLog.weight, refLog.reps)
                    : 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-3.5 transition"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center gap-3">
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
                            <span className="hidden xl:inline px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--accent-soft)] text-[var(--accent-text)] shrink-0">
                              {item.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] font-mono-ui mt-0.5 leading-snug">
                            {savedToday && prevLog ? (
                              <>
                                <span className="text-[var(--good)]">
                                  Today: {formatWorkoutLog(savedToday)}
                                </span>
                                <span className="mx-1.5 opacity-40">|</span>
                                <span>
                                  Last: {formatWorkoutLog(prevLog)} ({getShortDate(prevLog.log_date)})
                                </span>
                              </>
                            ) : savedToday ? (
                              <span className="text-[var(--good)]">
                                Saved: {formatWorkoutLog(savedToday)}
                              </span>
                            ) : prevLog ? (
                              <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                                <span>
                                  Last: <strong className="text-[var(--text-secondary)]">{formatWorkoutLog(prevLog)}</strong> ({getShortDate(prevLog.log_date)})
                                </span>
                                {!isDirty && (
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-[10px] font-medium leading-none">
                                    Pre-filled from last time
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span>
                                {cfg.mode === 'cardio_run'
                                  ? `Est. distance: ${draftDistKm} km`
                                  : `Not logged yet · default ${
                                      item.id === 'wu-cardio' ? '1 set' : `${defaultSets} sets`
                                    }${cfg.mode === 'time' ? ` × ${formatMinutes(cfg.defaultTime)}` : ''}`}
                              </span>
                            )}
                            {cfg.mode === 'cardio_run' && (savedToday || prevLog) && draftDistKm > 0 && (
                              <span className="ml-1.5 text-[var(--text-secondary)]">
                                · {draftDistKm} km
                              </span>
                            )}
                            {est1RM > 0 && (
                              <span className="ml-1.5 text-[var(--text-secondary)]">
                                · Est. 1RM {formatWeight(est1RM)} {refLog?.unit ?? unit}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {editing ? (
                        <div className="flex items-center gap-1.5 self-end lg:self-center">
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
                        <div className="flex flex-col sm:flex-row sm:items-end gap-2 shrink-0">
                          <div
                            className={`grid gap-2 sm:flex sm:items-end ${
                              cfg.needsWeight || cfg.needsCardioRun ? 'grid-cols-3' : 'grid-cols-2'
                            }`}
                          >
                            {cfg.needsCardioRun && (
                              <>
                                <NumberStepper
                                  label="Min"
                                  value={draft.weight}
                                  step={1}
                                  min={1}
                                  max={180}
                                  decimal
                                  ariaLabel={`${item.name} minutes`}
                                  widthClass="w-full sm:w-[96px]"
                                  onChange={(val) => updateDraft(item.id, 'weight', val, draft)}
                                />
                                <NumberStepper
                                  label="km/h"
                                  value={draft.reps}
                                  step={0.5}
                                  min={1}
                                  max={25}
                                  decimal
                                  ariaLabel={`${item.name} speed`}
                                  widthClass="w-full sm:w-[98px]"
                                  onChange={(val) => updateDraft(item.id, 'reps', val, draft)}
                                />
                                <NumberStepper
                                  label="Incl %"
                                  value={draft.sets}
                                  step={0.5}
                                  min={0}
                                  max={20}
                                  decimal
                                  ariaLabel={`${item.name} incline`}
                                  widthClass="w-full sm:w-[98px]"
                                  onChange={(val) => updateDraft(item.id, 'sets', val, draft)}
                                />
                              </>
                            )}
                            {cfg.needsWeight && (
                              <NumberStepper
                                label={unit}
                                value={draft.weight}
                                step={cfg.weightStep(unit)}
                                min={0}
                                max={999}
                                decimal
                                ariaLabel={`${item.name} weight`}
                                widthClass="w-full sm:w-[108px]"
                                onChange={(val) => updateDraft(item.id, 'weight', val, draft)}
                              />
                            )}

                            {cfg.needsSets && (
                              <NumberStepper
                                label="Sets"
                                value={draft.sets}
                                step={1}
                                min={1}
                                max={20}
                                ariaLabel={`${item.name} sets`}
                                widthClass="w-full sm:w-[92px]"
                                onChange={(val) => updateDraft(item.id, 'sets', val, draft)}
                              />
                            )}

                            {cfg.needsReps && (
                              <NumberStepper
                                label="Reps"
                                value={draft.reps}
                                step={1}
                                min={1}
                                max={500}
                                ariaLabel={`${item.name} reps`}
                                widthClass="w-full sm:w-[92px]"
                                onChange={(val) => updateDraft(item.id, 'reps', val, draft)}
                              />
                            )}

                            {cfg.needsTime && (
                              <NumberStepper
                                label="Min"
                                value={draft.weight}
                                step={cfg.timeStep}
                                min={0.5}
                                max={180}
                                decimal
                                ariaLabel={`${item.name} minutes`}
                                widthClass="w-full sm:w-[104px]"
                                onChange={(val) => updateDraft(item.id, 'weight', val, draft)}
                              />
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleSaveRow(item)}
                              aria-label={`Save ${item.name}`}
                              className={`flex-1 sm:flex-none h-11 sm:h-9 px-4 sm:px-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition shrink-0 ${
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
                              className={`w-11 h-11 sm:w-9 sm:h-9 rounded-xl border grid place-items-center shrink-0 transition ${
                                historyOpen
                                  ? 'border-[var(--border-glow)] text-[var(--accent-text)] bg-[var(--accent-soft)]'
                                  : 'border-[var(--border)] text-[var(--text-muted)] hover:text-[var(--text)]'
                              }`}
                            >
                              <History className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {!editing && coachSuggestion && (
                      <div className="mt-2.5 pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-mono-ui text-[10px] font-semibold shrink-0">
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>{coachSuggestion.source === 'ai' ? 'AI' : 'Next'}</span>
                          </span>
                          <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug min-w-0">
                            <strong className="text-[var(--text)] font-mono-ui">
                              {coachSummary}
                            </strong>{' '}
                            <span>{coachSuggestion.tip}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleApplySuggestion(item, coachSuggestion)}
                            className="h-8 sm:h-7 px-2.5 rounded-lg border border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)] text-[11px] font-semibold hover:opacity-90 transition"
                          >
                            Use
                          </button>
                          {userId && cfg.mode === 'weighted_reps' && (
                            <button
                              type="button"
                              disabled={isAskingAi}
                              onClick={() => handleAskAiCoach(item)}
                              aria-label={`Ask AI coach for ${item.name}`}
                              className="h-8 sm:h-7 px-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text)] text-[11px] font-medium transition disabled:opacity-50"
                            >
                              {isAskingAi ? '…' : 'AI tip'}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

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
                                  {formatWorkoutLog(h)}
                                </span>
                                {h.log_date === selectedDate && (
                                  <button
                                    type="button"
                                    onClick={() => deleteLog(selectedDate, item.id)}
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

          {editing && (
            <div className="mt-5 p-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] space-y-3">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
                <div>
                  <div className="text-xs font-semibold text-[var(--text)]">Default sets</div>
                  <div className="text-[11px] text-[var(--text-muted)]">Used for new exercises and coach targets.</div>
                </div>
                <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-semibold">
                  {[2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleDefaultSetsChange(n)}
                      className={`w-9 h-9 sm:w-8 sm:h-8 rounded-full transition ${
                        defaultSets === n ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={pickId}
                  onChange={(e) => setPickId(e.target.value)}
                  aria-label="Choose exercise"
                  className="flex-1 h-11 sm:h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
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
                  className="flex-1 h-11 sm:h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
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
                  onClick={() => savePlan(buildDefaultPlan(), unit)}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-text)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset split</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {trackerMode === 'gym' && (
        <DailySummaryPopup
          open={popupOpen}
          selectedDate={selectedDate}
          dayLabel={dayMeta.label}
          dayPlan={dayPlan}
          logs={logs}
          unit={unit}
          bodyWeightKg={tracker.bodyWeightKg}
          savedSummary={dailySummaries.find((s) => s.log_date === selectedDate) ?? null}
          onOpenProfile={() => {
            if (userId && onOpenProfile) onOpenProfile();
            else openAuth('Sign in with your email to save your body weight.');
          }}
          onClose={() => setPopupOpen(false)}
        />
      )}
    </section>
  );
}
