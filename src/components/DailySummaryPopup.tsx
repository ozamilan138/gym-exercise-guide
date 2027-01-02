'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ArrowUpRight, Check, Copy, Flame, Trophy, X } from 'lucide-react';
import {
  formatReadableDate,
  getTodayISO,
  type DailySummarySnapshot,
  type DayPlan,
  type WeightUnit,
  type WorkoutLog,
} from '@/data/defaultSplit';
import { convertWeight, formatWeight } from '@/lib/coach';
import { formatMinutes, getExerciseLogConfig } from '@/lib/exerciseLogConfig';
import {
  estimateActiveCalories,
  getBestEstimated1RM,
  getTotalCardioMinutes,
  getTotalHoldMinutes,
  getWeeklySetsByMuscle,
} from '@/lib/workoutMetrics';

interface DailySummaryPopupProps {
  open: boolean;
  selectedDate: string;
  dayLabel: string;
  dayPlan: DayPlan;
  logs: WorkoutLog[];
  unit: WeightUnit;
  bodyWeightKg: number | null;
  savedSummary?: DailySummarySnapshot | null;
  onOpenProfile?: () => void;
  onClose: () => void;
}

export default function DailySummaryPopup({
  open,
  selectedDate,
  dayLabel,
  dayPlan,
  logs,
  unit,
  bodyWeightKg,
  savedSummary = null,
  onOpenProfile,
  onClose,
}: DailySummaryPopupProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  const pctNumRef = useRef<HTMLSpanElement | null>(null);
  const volNumRef = useRef<HTMLDivElement | null>(null);
  const bestNumRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isToday = selectedDate === getTodayISO();
  const usePastSnapshot = Boolean(savedSummary && !isToday);

  const summary = useMemo(() => {
    const todayLogs = logs.filter((l) => l.log_date === selectedDate);
    const plannedCount = usePastSnapshot ? savedSummary!.planned_count : dayPlan.items.length;
    const completedPlanned = usePastSnapshot
      ? savedSummary!.completed_count
      : dayPlan.items.filter((item) => todayLogs.some((l) => l.exercise_key === item.id)).length;
    const displayFocus = usePastSnapshot && savedSummary!.focus ? savedSummary!.focus : dayPlan.focus;

    let totalSets = 0;
    let totalReps = 0;
    let totalVolume = 0;
    let prCount = 0;
    let topWeight = 0;

    for (const entry of todayLogs) {
      const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);
      if (cfg.mode === 'cardio_run') continue;
      totalSets += entry.sets;
      if (cfg.mode === 'time') continue;

      totalReps += entry.sets * entry.reps;
      if (cfg.mode !== 'weighted_reps') continue;

      const w = convertWeight(entry.weight, entry.unit, unit);
      totalVolume += w * entry.sets * entry.reps;

      if (w > topWeight) topWeight = w;

      const priorMax = logs
        .filter((l) => l.exercise_key === entry.exercise_key && l.log_date < selectedDate)
        .reduce((max, l) => Math.max(max, convertWeight(l.weight, l.unit, unit)), 0);

      if (w > 0 && priorMax > 0 && w > priorMax) {
        prCount += 1;
      }
    }

    // Group muscle progress (done / total) from the day's planned exercises
    const muscleMap = new Map<string, { done: number; total: number }>();
    for (const item of dayPlan.items) {
      const cur = muscleMap.get(item.label) ?? { done: 0, total: 0 };
      cur.total += 1;
      if (todayLogs.some((l) => l.exercise_key === item.id)) {
        cur.done += 1;
      }
      muscleMap.set(item.label, cur);
    }

    // Include any extra logged exercises not in the day plan
    for (const entry of todayLogs) {
      if (!dayPlan.items.some((i) => i.id === entry.exercise_key)) {
        const cur = muscleMap.get('Extra') ?? { done: 0, total: 0 };
        cur.done += 1;
        cur.total += 1;
        muscleMap.set('Extra', cur);
      }
    }

    const pct =
      plannedCount > 0
        ? Math.min(100, Math.round((completedPlanned / plannedCount) * 100))
        : todayLogs.length > 0
          ? 100
          : 0;

    const avgReps = totalSets > 0 ? Math.round(totalReps / totalSets) : 0;

    // Streak count ending at selectedDate (or previous day if nothing logged yet)
    const loggedDates = new Set(logs.map((l) => l.log_date));
    let streak = 0;
    const [sy, sm, sd] = selectedDate.split('-').map(Number);
    if (sy && sm && sd) {
      const cursor = new Date(sy, sm - 1, sd);
      if (!loggedDates.has(selectedDate)) cursor.setDate(cursor.getDate() - 1);
      for (let i = 0; i < 60; i++) {
        const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
        if (loggedDates.has(iso)) {
          streak += 1;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }
    }

    const effectiveBodyWeight =
      usePastSnapshot && savedSummary!.body_weight_kg !== null
        ? savedSummary!.body_weight_kg
        : bodyWeightKg;
    const liveCal = estimateActiveCalories(todayLogs, effectiveBodyWeight);
    const calorieEst =
      usePastSnapshot &&
      savedSummary!.est_kcal_low !== null &&
      savedSummary!.est_kcal_high !== null
        ? {
            low: savedSummary!.est_kcal_low,
            high: savedSummary!.est_kcal_high,
            mid: Math.round((savedSummary!.est_kcal_low + savedSummary!.est_kcal_high) / 2),
            activeMinutes: liveCal?.activeMinutes ?? 0,
            sessionMinutes: liveCal?.sessionMinutes ?? 0,
          }
        : liveCal;
    const best1RM = getBestEstimated1RM(todayLogs, unit);
    const holdMinutes = getTotalHoldMinutes(todayLogs);
    const cardioMinutes = getTotalCardioMinutes(todayLogs);
    const weeklySets = getWeeklySetsByMuscle(logs, selectedDate);

    return {
      todayLogs,
      plannedCount,
      completedPlanned,
      displayFocus,
      totalSets,
      totalReps,
      avgReps,
      totalVolume: Math.round(totalVolume),
      topWeight,
      prCount,
      streak,
      pct,
      isDone: pct === 100 && (todayLogs.length > 0 || completedPlanned > 0),
      muscles: Array.from(muscleMap.entries()).slice(0, 4),
      calorieEst,
      effectiveBodyWeight,
      best1RM,
      holdMinutes,
      cardioMinutes,
      weeklySets,
    };
  }, [logs, dayPlan.items, dayPlan.focus, selectedDate, unit, bodyWeightKg, savedSummary, usePastSnapshot]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !mounted) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      if (pctNumRef.current) pctNumRef.current.textContent = String(summary.pct);
      if (volNumRef.current) volNumRef.current.textContent = summary.totalVolume.toLocaleString();
      if (bestNumRef.current) bestNumRef.current.textContent = formatWeight(summary.topWeight);
      return;
    }

    const counters = { pct: 0, vol: 0, best: 0 };
    const ctx = gsap.context(() => {
      gsap.to(counters, {
        pct: summary.pct,
        vol: summary.totalVolume,
        best: summary.topWeight,
        duration: 0.78,
        delay: 0.1,
        ease: 'power2.out',
        onUpdate: () => {
          if (pctNumRef.current) pctNumRef.current.textContent = String(Math.round(counters.pct));
          if (volNumRef.current) volNumRef.current.textContent = Math.round(counters.vol).toLocaleString();
          if (bestNumRef.current) {
            bestNumRef.current.textContent = formatWeight(Math.round(counters.best * 2) / 2);
          }
        },
      });
    });

    return () => ctx.revert();
  }, [open, mounted, summary.pct, summary.totalVolume, summary.topWeight]);

  const handleCopy = async () => {
    const lines = [
      `EightGates Summary: ${dayLabel} ${summary.displayFocus} (${selectedDate})`,
      `Done: ${summary.completedPlanned}${summary.plannedCount > 0 ? ` / ${summary.plannedCount}` : ''} exercises (${summary.pct}%)`,
      `Sets: ${summary.totalSets} | Reps: ${summary.totalReps} | Volume: ${summary.totalVolume.toLocaleString()} ${unit}`,
    ];
    if (summary.best1RM) {
      lines.push(`Best Est. 1RM: ${formatWeight(summary.best1RM.value)} ${unit} (${summary.best1RM.exerciseName})`);
    }
    if (summary.holdMinutes > 0) {
      lines.push(`Hold time: ${formatMinutes(summary.holdMinutes)}`);
    }
    if (summary.calorieEst) {
      lines.push(`Est. active kcal: ~${summary.calorieEst.low}-${summary.calorieEst.high} kcal (est.)`);
    }
    if (summary.prCount > 0) lines.push(`Personal bests: ${summary.prCount}`);
    for (const l of summary.todayLogs) {
      lines.push(`- ${l.exercise_name}: ${l.weight} ${l.unit}, ${l.sets} x ${l.reps}`);
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  if (!mounted) return null;

  const size = 168;
  const stroke = 11;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const topLabel = isToday ? dayLabel : `${formatReadableDate(selectedDate)}`;
  const doneSubtitle =
    summary.plannedCount > 0
      ? `${summary.completedPlanned} of ${summary.plannedCount} done`
      : summary.todayLogs.length > 0
        ? `${summary.todayLogs.length} logged`
        : 'Rest day';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="summary-popup-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          data-lenis-prevent
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="summary-popup-card"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 360, damping: 28 } }}
            exit={{ opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.15, ease: 'easeOut' } }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="daily-summary-popup-title"
            data-testid="daily-summary-popup"
            className="relative w-full max-w-[400px] max-h-[90dvh] overflow-y-auto rounded-[32px] border border-white/10 bg-[#0b0d12] p-6 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
          >
            {/* Ambient glow behind ring */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-[260px] h-[260px] rounded-full blur-[70px] opacity-45"
              style={{
                background: summary.isDone
                  ? 'radial-gradient(circle, rgba(15,209,122,0.55) 0%, transparent 70%)'
                  : 'radial-gradient(circle, rgba(255,77,61,0.55) 0%, rgba(245,166,35,0.25) 45%, transparent 72%)',
              }}
            />

            <div className="relative z-10 flex flex-col items-center">
              {/* Top row: Day label + streak + close */}
              <div className="w-full flex items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] font-mono-ui uppercase tracking-widest text-neutral-400 truncate">
                    {topLabel}
                  </span>
                  {usePastSnapshot && (
                    <span className="px-1.5 py-0.5 rounded bg-white/[0.06] border border-white/10 text-[9.5px] font-mono-ui text-neutral-400 shrink-0">
                      Saved
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {summary.streak > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] border border-white/10 text-amber-300 text-[11px] font-mono-ui font-semibold">
                      <Flame className="w-3 h-3" />
                      <span>{summary.streak}d</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close summary"
                    className="w-9 h-9 rounded-full grid place-items-center bg-white/[0.06] border border-white/10 text-neutral-300 hover:text-white transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Glowing Radial Ring */}
              <div className="relative grid place-items-center mb-5" style={{ width: size, height: size }}>
                <svg width={size} height={size} className="-rotate-90 overflow-visible">
                  <defs>
                    <linearGradient id="summaryRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={summary.isDone ? '#0fd17a' : '#ff4d3d'} />
                      <stop offset="100%" stopColor={summary.isDone ? '#34d399' : '#f5a623'} />
                    </linearGradient>
                    <filter id="summaryRingGlow" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth={stroke}
                  />
                  <motion.circle
                    key={`ring-${selectedDate}-${summary.pct}`}
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke="url(#summaryRingGrad)"
                    strokeWidth={stroke}
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    filter="url(#summaryRingGlow)"
                    initial={{ strokeDashoffset: circ }}
                    animate={{ strokeDashoffset: circ * (1 - summary.pct / 100) }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-[42px] font-bold leading-none tracking-tight tabular-nums text-white">
                    <span ref={pctNumRef}>0</span>
                    <span className="text-xl text-neutral-400">%</span>
                  </span>
                  <span className="mt-1.5 text-[11px] font-mono-ui uppercase tracking-wider text-neutral-400">
                    {doneSubtitle}
                  </span>
                </div>
              </div>

              <h2
                id="daily-summary-popup-title"
                className="font-display text-xl font-bold tracking-tight text-white text-center"
              >
                {summary.displayFocus}
              </h2>

              {summary.prCount > 0 && (
                <motion.div
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
                  className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-amber-300"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>
                    {summary.prCount} {summary.prCount === 1 ? 'personal best' : 'personal bests'} today
                  </span>
                </motion.div>
              )}

              {/* Borderless hairline stats */}
              <div className="w-full grid grid-cols-3 divide-x divide-white/10 mt-5 py-3.5 border-y border-white/10 text-center">
                <div>
                  <div ref={volNumRef} className="font-display text-lg font-bold text-white tabular-nums">
                    0
                  </div>
                  <div className="text-[10px] font-mono-ui uppercase tracking-wider text-neutral-500 mt-0.5">
                    Vol {unit}
                  </div>
                </div>
                <div>
                  <div className="font-display text-lg font-bold text-white tabular-nums">
                    {summary.totalSets > 0 ? `${summary.totalSets}` : '0'}
                  </div>
                  <div className="text-[10px] font-mono-ui uppercase tracking-wider text-neutral-500 mt-0.5">
                    Sets
                  </div>
                </div>
                <div>
                  <div className="font-display text-lg font-bold text-white tabular-nums">
                    {summary.best1RM ? formatWeight(summary.best1RM.value) : <span ref={bestNumRef}>0</span>}
                  </div>
                  <div className="text-[10px] font-mono-ui uppercase tracking-wider text-neutral-500 mt-0.5">
                    Est. 1RM
                  </div>
                </div>
              </div>

              {/* Estimated active calories + hold time strip */}
              <div className="w-full mt-3.5 px-3.5 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {summary.calorieEst ? (
                    <span className="text-neutral-200 font-mono-ui tabular-nums">
                      <strong>~{summary.calorieEst.low}–{summary.calorieEst.high}</strong>{' '}
                      <span className="text-neutral-400">kcal est.</span>
                    </span>
                  ) : summary.effectiveBodyWeight === null ? (
                    <span className="text-neutral-400">Add body weight for est. kcal</span>
                  ) : (
                    <span className="text-neutral-400">Log sets to see est. kcal</span>
                  )}
                </div>

                {summary.cardioMinutes > 0 ? (
                  <span className="text-[11px] font-mono-ui text-amber-300 shrink-0">
                    Cardio: {formatMinutes(summary.cardioMinutes)}
                  </span>
                ) : summary.holdMinutes > 0 ? (
                  <span className="text-[11px] font-mono-ui text-emerald-300 shrink-0">
                    Hold: {formatMinutes(summary.holdMinutes)}
                  </span>
                ) : summary.effectiveBodyWeight === null && onOpenProfile ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProfile();
                    }}
                    className="text-[11px] font-semibold text-amber-300 hover:underline shrink-0"
                  >
                    Set weight
                  </button>
                ) : summary.calorieEst ? (
                  <span className="text-[10.5px] font-mono-ui text-neutral-500 shrink-0">
                    ~{summary.calorieEst.sessionMinutes} min
                  </span>
                ) : null}
              </div>

              {/* Hidden ref fallback when best1RM is shown so GSAP never throws */}
              {summary.best1RM && <span ref={bestNumRef} className="sr-only" aria-hidden="true" />}

              {/* Rolling 7-day hard sets per muscle (10-20 target) */}
              {summary.weeklySets.length > 0 && (
                <div className="w-full mt-4 space-y-2">
                  <div className="flex items-center justify-between text-[10px] font-mono-ui uppercase tracking-wider text-neutral-500">
                    <span>Weekly sets (7 days)</span>
                    <span>Target 10–20</span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    {summary.weeklySets.slice(0, 6).map((m) => {
                      const pctBar = Math.min(100, Math.round((m.sets / m.targetMax) * 100));
                      const inRange = m.sets >= m.targetMin;
                      return (
                        <div key={m.muscle} className="space-y-0.5">
                          <div className="flex items-center justify-between text-[10.5px] font-mono-ui">
                            <span className="text-neutral-300 truncate">{m.muscle}</span>
                            <span className={inRange ? 'text-emerald-400 font-semibold' : 'text-neutral-400'}>
                              {m.sets}
                            </span>
                          </div>
                          <div className="h-1 rounded-full bg-white/[0.08] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{
                                width: `${pctBar}%`,
                                background: inRange ? '#0fd17a' : m.sets > 0 ? '#ff4d3d' : 'transparent',
                              }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Muscle dot row */}
              {summary.muscles.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 mt-4 text-[11px] font-mono-ui text-neutral-300">
                  {summary.muscles.map(([label, m]) => (
                    <span key={label} className="inline-flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          background:
                            m.done === m.total && m.total > 0
                              ? '#0fd17a'
                              : m.done > 0
                                ? '#ff4d3d'
                                : '#3f4452',
                        }}
                      />
                      <span>
                        {label} {m.done}/{m.total}
                      </span>
                    </span>
                  ))}
                </div>
              )}

              {/* Bottom CTA row */}
              <div className="w-full flex items-center gap-2 mt-6">
                {summary.todayLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Copy workout summary"
                    className="h-12 px-4 rounded-full bg-white/[0.06] border border-white/12 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white/[0.1] transition shrink-0"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 h-12 rounded-full bg-white text-black text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition"
                >
                  <span>{summary.todayLogs.length > 0 ? 'Continue session' : 'Start session'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
