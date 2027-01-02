'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExercisePlayer } from '@/lib/player';
import { BASE_PATH, type ExerciseItem } from '@/data/exercises';
import type { WeightUnit, WorkoutLog } from '@/data/defaultSplit';
import { CLIP_META } from '@/data/clipMeta';
import { getThumbnailUrl } from '@/lib/thumbnails';
import { X, ChevronLeft, ChevronRight, AlertTriangle, CheckCircle2, RotateCcw, Check, Sparkles } from 'lucide-react';
import { formatWeight, getLocalCoachSuggestion, getShortDate } from '@/lib/coach';
import {
  decodeTreadmill,
  encodeTreadmill,
  formatMinutes,
  formatWorkoutLog,
  getExerciseLogConfig,
} from '@/lib/exerciseLogConfig';
import NumberStepper from '@/components/NumberStepper';

interface ExerciseModalProps {
  exercise: ExerciseItem | null;
  index: number;
  total: number;
  theme: 'dark' | 'light';
  unit?: WeightUnit;
  defaultSets?: number;
  todayLog?: WorkoutLog | null;
  lastLog?: WorkoutLog | null;
  priorLogs?: WorkoutLog[];
  onSaveLog?: (weight: number, sets: number, reps: number) => Promise<boolean>;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export default function ExerciseModal({
  exercise,
  index,
  total,
  theme,
  unit = 'kg',
  defaultSets = 2,
  todayLog = null,
  lastLog = null,
  priorLogs = [],
  onSaveLog,
  onClose,
  onPrev,
  onNext,
}: ExerciseModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef<ExercisePlayer | null>(null);

  const [variantIdx, setVariantIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [frame, setFrame] = useState(0);
  const [frames, setFrames] = useState(1);
  const [selectedMuscle, setSelectedMuscle] = useState(0);
  const [activeMistakeId, setActiveMistakeId] = useState<string | null>(null);
  const [showWrong, setShowWrong] = useState(false);

  // Direct inline "Log today" state inside the Guide modal
  const [logWeight, setLogWeight] = useState('');
  const [logSets, setLogSets] = useState(String(defaultSets));
  const [logReps, setLogReps] = useState('10');
  const [logDirty, setLogDirty] = useState(false);

  const logCfg = exercise ? getExerciseLogConfig(exercise.id, exercise.name) : null;

  const coachSuggestion = exercise
    ? getLocalCoachSuggestion(exercise.name, priorLogs, unit, defaultSets)
    : null;

  const coachSummary =
    coachSuggestion && logCfg
      ? logCfg.mode === 'cardio_run'
        ? `${formatMinutes(coachSuggestion.targetWeight)}`
        : logCfg.mode === 'time'
          ? `${coachSuggestion.targetSets}×${formatMinutes(coachSuggestion.targetWeight)}`
          : logCfg.mode === 'bw_reps'
            ? `${coachSuggestion.targetSets}×${coachSuggestion.targetReps} reps`
            : `${formatWeight(coachSuggestion.targetWeight)} ${unit} · ${coachSuggestion.targetSets}×${coachSuggestion.targetReps}`
      : '';

  useEffect(() => {
    const cfg = exercise ? getExerciseLogConfig(exercise.id, exercise.name) : null;
    const src = todayLog ?? lastLog;
    if (cfg?.mode === 'cardio_run') {
      if (src) {
        const t = decodeTreadmill(src);
        setLogWeight(String(t.minutes));
        setLogSets(String(t.inclinePct));
        setLogReps(String(t.speedKmh));
      } else {
        setLogWeight(String(cfg.defaultTime));
        setLogSets('0');
        setLogReps('7');
      }
    } else if (cfg?.mode === 'time') {
      const defSets = exercise?.id === 'wu-cardio' ? 1 : defaultSets;
      setLogWeight(src && src.weight > 0 ? String(src.weight) : String(cfg.defaultTime));
      setLogSets(src ? String(src.sets) : String(defSets));
      setLogReps('1');
    } else if (cfg?.mode === 'bw_reps') {
      setLogWeight('0');
      setLogSets(src ? String(src.sets) : String(defaultSets));
      setLogReps(src ? String(src.reps) : String(cfg.defaultReps));
    } else {
      setLogWeight(src ? String(src.weight) : '0');
      setLogSets(src ? String(src.sets) : String(defaultSets));
      setLogReps(src ? String(src.reps) : String(cfg?.defaultReps ?? 10));
    }
    setLogDirty(false);
  }, [exercise?.id, exercise?.name, defaultSets, todayLog?.weight, todayLog?.sets, todayLog?.reps, todayLog?.log_date, lastLog?.weight, lastLog?.sets, lastLog?.reps]);

  const handleSaveModalLog = async () => {
    if (!onSaveLog || !logCfg) return;
    let weightVal: number;
    let setsVal: number;
    let repsVal: number;
    if (logCfg.mode === 'cardio_run') {
      const enc = encodeTreadmill(
        Number(logWeight || logCfg.defaultTime),
        Number(logReps || 7),
        Number(logSets || 0)
      );
      weightVal = enc.weight;
      setsVal = enc.sets;
      repsVal = enc.reps;
    } else {
      weightVal =
        logCfg.mode === 'time'
          ? Math.max(0.5, Number(logWeight || logCfg.defaultTime))
          : logCfg.mode === 'bw_reps'
            ? 0
            : Math.max(0, Number(logWeight || 0));
      setsVal = Math.max(1, Number(logSets || defaultSets));
      repsVal = logCfg.mode === 'time' ? 1 : Math.max(1, Number(logReps || logCfg.defaultReps));
    }
    const ok = await onSaveLog(weightVal, setsVal, repsVal);
    if (ok) setLogDirty(false);
  };

  const isLogSaved = Boolean(todayLog) && !logDirty;

  const activeClipId = exercise
    ? exercise.variants?.[variantIdx]?.clipId ?? exercise.clipId
    : null;
  const meta = activeClipId ? CLIP_META[activeClipId] : null;

  useEffect(() => {
    setVariantIdx(0);
    setSelectedMuscle(0);
    setActiveMistakeId(null);
    setShowWrong(false);
    setLoadError(false);
  }, [exercise?.id]);

  // Guaranteed single lifecycle: initialize player, load clip, always clear loader
  useEffect(() => {
    if (!exercise || !activeClipId) {
      if (playerRef.current) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!playerRef.current) {
      playerRef.current = new ExercisePlayer(canvas, {
        data: `${BASE_PATH}/data`,
        accent: theme === 'light' ? 0xdc3f2e : 0xff4d3d,
        background: null,
        onFrame: (f) => setFrame(f),
        onMuscle: (m) => setSelectedMuscle(m),
      });
    }

    const p = playerRef.current;
    let alive = true;
    setLoading(true);
    setLoadError(false);
    setSelectedMuscle(0);
    setActiveMistakeId(null);
    setShowWrong(false);

    const shares = CLIP_META[activeClipId]?.muscles.map((m) => m.share) ?? [1];
    p.load(activeClipId, 'male', shares)
      .then((ok) => {
        if (!alive) return;
        if (ok) {
          setFrames(Math.max(1, p.frames));
          p.play();
        }
      })
      .catch(() => {
        if (alive) setLoadError(true);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exercise?.id, activeClipId, retryTick]);

  useEffect(() => {
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    playerRef.current?.setColors(theme === 'light' ? 0xdc3f2e : 0xff4d3d, null);
  }, [theme]);

  useEffect(() => {
    if (!exercise) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [exercise, onClose, onPrev, onNext]);

  const handleSelectMuscle = (mIdx: number) => {
    const next = selectedMuscle === mIdx ? 0 : mIdx;
    setSelectedMuscle(next);
    playerRef.current?.select(next);
  };

  const handleMistakeToggle = (m: { id: string; region: string }) => {
    const p = playerRef.current;
    if (!p) return;
    if (activeMistakeId === m.id) {
      const nextWrong = !showWrong;
      setShowWrong(nextWrong);
      p.compare({ id: m.id, region: m.region }, nextWrong);
    } else {
      setActiveMistakeId(m.id);
      setShowWrong(true);
      p.compare({ id: m.id, region: m.region }, true);
    }
  };

  const clearMistake = () => {
    setActiveMistakeId(null);
    setShowWrong(false);
    playerRef.current?.compare(null);
  };

  return (
    <AnimatePresence>
      {exercise && (
        <motion.div
          key="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          data-lenis-prevent
          className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/75 backdrop-blur-md overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="modal-card"
            initial={{ opacity: 0, y: 18, scale: 0.975 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-ex-title"
            data-lenis-prevent
            className="w-full max-w-5xl max-h-[95dvh] flex flex-col rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden pb-[env(safe-area-inset-bottom)]"
          >
            {/* Top bar */}
            <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-[var(--border)] bg-[var(--surface)] shrink-0">
              <div className="flex items-center gap-3">
                <span className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {exercise.isWarmup ? 'Warm-up' : exercise.group}
                </span>
                <span className="font-mono-ui text-[11px] text-[var(--text-muted)]">
                  {index + 1} / {total}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous exercise"
                  className="w-9 h-9 rounded-full grid place-items-center border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text)] transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next exercise"
                  className="w-9 h-9 rounded-full grid place-items-center border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text)] transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-9 h-9 rounded-full grid place-items-center border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text)] transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="overflow-y-auto p-4 sm:p-6 space-y-5" data-lenis-prevent>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="modal-ex-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                    {exercise.name}
                  </h2>
                  <p className="mt-1.5 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <span className={`w-2 h-2 rounded-full ${exercise.isWarmup ? 'bg-[var(--support)]' : 'bg-[var(--accent)]'}`} />
                    <strong className={exercise.isWarmup ? 'text-[var(--support-text)]' : 'text-[var(--accent-text)]'}>
                      {exercise.area}
                    </strong>
                  </p>
                </div>

                {exercise.variants && (
                  <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]">
                    {exercise.variants.map((v, i) => (
                      <button
                        key={v.clipId}
                        type="button"
                        onClick={() => setVariantIdx(i)}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                          i === variantIdx
                            ? 'bg-[var(--text)] text-[var(--bg)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4">
                {/* 3D Stage */}
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden flex flex-col">
                  <div className="relative aspect-[4/3] w-full stage-surface touch-none cursor-grab active:cursor-grabbing">
                    {loading && activeClipId && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getThumbnailUrl(activeClipId, 'male')}
                        alt={exercise.name}
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      />
                    )}
                    <canvas ref={canvasRef} className="relative w-full h-full block" />

                    {loading && (
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 flex items-center gap-2 text-[11px] font-mono-ui text-neutral-100 pointer-events-none">
                        <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                        Loading model…
                      </div>
                    )}

                    {loadError && !loading && (
                      <button
                        type="button"
                        onClick={() => setRetryTick((t) => t + 1)}
                        className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-[var(--accent)] text-white flex items-center gap-1.5 text-xs font-medium shadow-lg"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retry</span>
                      </button>
                    )}

                    {activeMistakeId && (
                      <div
                        className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-mono-ui font-semibold flex items-center gap-1.5 backdrop-blur-md border ${
                          showWrong
                            ? 'bg-[var(--bad-soft)] text-[var(--bad)] border-[var(--bad)]/40'
                            : 'bg-[var(--good-soft)] text-[var(--good)] border-[var(--good)]/40'
                        }`}
                      >
                        {showWrong ? <AlertTriangle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>{showWrong ? 'WRONG FORM' : 'GOOD FORM'}</span>
                      </div>
                    )}
                  </div>

                  {/* Clean frame scrubber only */}
                  <div className="px-4 py-3 border-t border-[var(--border)] bg-[var(--surface)] flex items-center">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, frames - 1)}
                      value={frame}
                      aria-label="Frame scrubber"
                      onChange={(e) => {
                        const f = Number(e.target.value);
                        setFrame(f);
                        playerRef.current?.seek(f);
                      }}
                      className="scrubber w-full"
                    />
                  </div>
                </div>

                {/* Muscles + Mistakes */}
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 flex flex-col gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Muscles
                      </span>
                      {selectedMuscle > 0 && (
                        <button
                          type="button"
                          onClick={() => handleSelectMuscle(0)}
                          className="text-[10.5px] font-mono-ui text-[var(--accent-text)] hover:underline"
                        >
                          Show all
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {(meta?.muscles ?? []).map((m, i) => {
                        const mIdx = i + 1;
                        const active = selectedMuscle === mIdx;
                        return (
                          <button
                            key={m.name}
                            type="button"
                            onClick={() => handleSelectMuscle(mIdx)}
                            className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg border text-left transition ${
                              active
                                ? 'bg-[var(--accent-soft)] border-[var(--border-glow)]'
                                : 'bg-[var(--surface-subtle)] border-[var(--border)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <span className="text-xs font-medium flex-1">{m.name}</span>
                            <div className="w-20 h-1.5 rounded-full bg-black/20 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--accent)]"
                                style={{ width: `${Math.round(m.share * 100)}%`, opacity: 0.45 + m.share * 0.55 }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {meta?.mistakes && meta.mistakes.length > 0 && (
                    <div className="pt-3 border-t border-[var(--border)]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Common Mistakes
                        </span>
                        {activeMistakeId && (
                          <button
                            type="button"
                            onClick={clearMistake}
                            className="text-[10.5px] font-mono-ui text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5">
                        {meta.mistakes.map((m) => {
                          const isActive = activeMistakeId === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => handleMistakeToggle(m)}
                              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left text-xs transition ${
                                isActive
                                  ? showWrong
                                    ? 'bg-[var(--bad-soft)] border-[var(--bad)]/40 text-[var(--bad)]'
                                    : 'bg-[var(--good-soft)] border-[var(--good)]/40 text-[var(--good)]'
                                  : 'bg-[var(--surface-subtle)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                              }`}
                            >
                              <span className="font-medium">{m.label}</span>
                              {isActive && (
                                <span className="font-mono-ui text-[9.5px] uppercase shrink-0">
                                  {showWrong ? 'Good →' : 'Wrong →'}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {onSaveLog && logCfg && (
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 sm:px-4 space-y-2.5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div>
                      <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                        Log today
                      </span>
                      <div className="text-xs font-mono-ui text-[var(--text-muted)] mt-0.5">
                        {todayLog ? (
                          `Saved: ${formatWorkoutLog(todayLog)}`
                        ) : lastLog ? (
                          <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                            <span>
                              Last: {formatWorkoutLog(lastLog)} ({getShortDate(lastLog.log_date)})
                            </span>
                            {!logDirty && (
                              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-[10px] font-medium leading-none">
                                Pre-filled from last time
                              </span>
                            )}
                          </span>
                        ) : logCfg.mode === 'cardio_run' ? (
                          `Est. distance: ${
                            Math.round((Number(logReps || 0) * (Number(logWeight || 0) / 60)) * 100) / 100
                          } km · flat or incline`
                        ) : (
                          `Save to your Tracker · default ${
                            exercise?.id === 'wu-cardio' ? '1 set' : `${defaultSets} sets`
                          }${
                            logCfg.mode === 'time' ? ` × ${formatMinutes(logCfg.defaultTime)}` : ''
                          }`
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-end gap-2 shrink-0">
                      <div
                        className={`grid gap-2 sm:flex sm:items-end ${
                          logCfg.needsWeight || logCfg.needsCardioRun ? 'grid-cols-3' : 'grid-cols-2'
                        }`}
                      >
                        {logCfg.needsCardioRun && (
                          <>
                            <NumberStepper
                              label="Min"
                              value={logWeight}
                              step={1}
                              min={1}
                              max={180}
                              decimal
                              ariaLabel="Log minutes"
                              widthClass="w-full sm:w-[96px]"
                              onChange={(val) => {
                                setLogWeight(val);
                                setLogDirty(true);
                              }}
                            />
                            <NumberStepper
                              label="km/h"
                              value={logReps}
                              step={0.5}
                              min={1}
                              max={25}
                              decimal
                              ariaLabel="Log speed"
                              widthClass="w-full sm:w-[98px]"
                              onChange={(val) => {
                                setLogReps(val);
                                setLogDirty(true);
                              }}
                            />
                            <NumberStepper
                              label="Incl %"
                              value={logSets}
                              step={0.5}
                              min={0}
                              max={20}
                              decimal
                              ariaLabel="Log incline"
                              widthClass="w-full sm:w-[98px]"
                              onChange={(val) => {
                                setLogSets(val);
                                setLogDirty(true);
                              }}
                            />
                          </>
                        )}
                        {logCfg.needsWeight && (
                          <NumberStepper
                            label={unit}
                            value={logWeight}
                            step={logCfg.weightStep(unit)}
                            min={0}
                            max={999}
                            decimal
                            ariaLabel="Log weight"
                            widthClass="w-full sm:w-[108px]"
                            onChange={(val) => {
                              setLogWeight(val);
                              setLogDirty(true);
                            }}
                          />
                        )}
                        {logCfg.needsSets && (
                          <NumberStepper
                            label="Sets"
                            value={logSets}
                            step={1}
                            min={1}
                            max={20}
                            ariaLabel="Log sets"
                            widthClass="w-full sm:w-[92px]"
                            onChange={(val) => {
                              setLogSets(val);
                              setLogDirty(true);
                            }}
                          />
                        )}
                        {logCfg.needsReps && (
                          <NumberStepper
                            label="Reps"
                            value={logReps}
                            step={1}
                            min={1}
                            max={500}
                            ariaLabel="Log reps"
                            widthClass="w-full sm:w-[92px]"
                            onChange={(val) => {
                              setLogReps(val);
                              setLogDirty(true);
                            }}
                          />
                        )}
                        {logCfg.needsTime && (
                          <NumberStepper
                            label="Min"
                            value={logWeight}
                            step={logCfg.timeStep}
                            min={0.5}
                            max={180}
                            decimal
                            ariaLabel="Log minutes"
                            widthClass="w-full sm:w-[104px]"
                            onChange={(val) => {
                              setLogWeight(val);
                              setLogDirty(true);
                            }}
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleSaveModalLog}
                        className={`h-11 sm:h-9 px-4 sm:px-3.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition shrink-0 ${
                          isLogSaved
                            ? 'bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)]/40'
                            : 'bg-[var(--accent)] text-white hover:opacity-90'
                        }`}
                      >
                        {isLogSaved ? <Check className="w-4 h-4" /> : 'Save'}
                      </button>
                    </div>
                  </div>

                  {coachSuggestion && (
                    <div className="pt-2.5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-mono-ui text-[10px] font-semibold shrink-0">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Next</span>
                        </span>
                        <p className="text-[11.5px] text-[var(--text-secondary)] leading-snug">
                          <strong className="text-[var(--text)] font-mono-ui">
                            {coachSummary}
                          </strong>{' '}
                          <span>{coachSuggestion.tip}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (logCfg.mode === 'cardio_run') {
                            const t = decodeTreadmill({
                              weight: coachSuggestion.targetWeight,
                              sets: coachSuggestion.targetSets,
                              reps: coachSuggestion.targetReps,
                            });
                            setLogWeight(String(t.minutes));
                            setLogSets(String(t.inclinePct));
                            setLogReps(String(t.speedKmh));
                          } else {
                            setLogWeight(
                              logCfg.mode === 'bw_reps' ? '0' : String(coachSuggestion.targetWeight)
                            );
                            setLogSets(String(coachSuggestion.targetSets));
                            setLogReps(
                              logCfg.mode === 'time' ? '1' : String(coachSuggestion.targetReps)
                            );
                          }
                          setLogDirty(true);
                        }}
                        className="h-8 sm:h-7 px-2.5 rounded-lg border border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)] text-[11px] font-semibold"
                      >
                        Use
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-4">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
                  <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-3">
                    How to do it
                  </h3>
                  <ol className="space-y-2 pl-5 list-decimal text-sm text-[var(--text)]">
                    {exercise.steps.map((s) => (
                      <li key={s} className="leading-relaxed marker:text-[var(--accent)] marker:font-semibold">
                        {s}
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 sm:p-5">
                  <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                    Keep in mind
                  </h3>
                  <p className="text-sm text-[var(--text)] leading-relaxed">{exercise.tip}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
