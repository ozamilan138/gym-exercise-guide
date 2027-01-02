'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ArrowUpRight, Check, Copy, Flame, Trophy, X } from 'lucide-react';
import {
  formatReadableDate,
  getTodayISO,
  type DayPlan,
  type WeightUnit,
  type WorkoutLog,
} from '@/data/defaultSplit';
import { convertWeight, formatWeight } from '@/lib/coach';
import { getExerciseLogConfig } from '@/lib/exerciseLogConfig';

interface DailySummaryPopupProps {
  open: boolean;
  selectedDate: string;
  dayLabel: string;
  dayPlan: DayPlan;
  logs: WorkoutLog[];
  unit: WeightUnit;
  onClose: () => void;
}

export default function DailySummaryPopup({
  open,
  selectedDate,
  dayLabel,
  dayPlan,
  logs,
  unit,
  onClose,
}: DailySummaryPopupProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  const pctNumRef = useRef<HTMLSpanElement | null>(null);
  const volNumRef = useRef<HTMLDivElement | null>(null);
  const bestNumRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const summary = useMemo(() => {
    const todayLogs = logs.filter((l) => l.log_date === selectedDate);
    const plannedCount = dayPlan.items.length;
    const completedPlanned = dayPlan.items.filter((item) =>
      todayLogs.some((l) => l.exercise_key === item.id)
    ).length;

    let totalSets = 0;
    let totalReps = 0;
    let totalVolume = 0;
    let prCount = 0;
    let topWeight = 0;

    for (const entry of todayLogs) {
      const cfg = getExerciseLogConfig(entry.exercise_key, entry.exercise_name);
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

    return {
      todayLogs,
      plannedCount,
      completedPlanned,
      totalSets,
      totalReps,
      avgReps,
      totalVolume: Math.round(totalVolume),
      topWeight,
      prCount,
      streak,
      pct,
      isDone: pct === 100 && todayLogs.length > 0,
      muscles: Array.from(muscleMap.entries()).slice(0, 4),
    };
  }, [logs, dayPlan.items, selectedDate, unit]);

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
      `EightGates Summary: ${dayLabel} ${dayPlan.focus} (${selectedDate})`,
      `Done: ${summary.completedPlanned}${summary.plannedCount > 0 ? ` / ${summary.plannedCount}` : ''} exercises (${summary.pct}%)`,
      `Sets: ${summary.totalSets} | Reps: ${summary.totalReps} | Volume: ${summary.totalVolume.toLocaleString()} ${unit}`,
    ];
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
  const isToday = selectedDate === getTodayISO();
  const topLabel = isToday ? dayLabel : formatReadableDate(selectedDate);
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
            className="relative w-full max-w-[390px] rounded-[32px] border border-white/10 bg-[#0b0d12] p-6 overflow-hidden shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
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
                <span className="text-[11px] font-mono-ui uppercase tracking-widest text-neutral-400">
                  {topLabel}
                </span>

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
                {dayPlan.focus}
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
              <div className="w-full grid grid-cols-3 divide-x divide-white/10 mt-6 py-3.5 border-y border-white/10 text-center">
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
                    {summary.totalSets > 0 ? `${summary.totalSets}×${summary.avgReps}` : '0'}
                  </div>
                  <div className="text-[10px] font-mono-ui uppercase tracking-wider text-neutral-500 mt-0.5">
                    Sets
                  </div>
                </div>
                <div>
                  <div ref={bestNumRef} className="font-display text-lg font-bold text-white tabular-nums">
                    0
                  </div>
                  <div className="text-[10px] font-mono-ui uppercase tracking-wider text-neutral-500 mt-0.5">
                    Best {unit}
                  </div>
                </div>
              </div>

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
