'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ExercisePlayer, type Sex } from '@/lib/player';
import { BASE_PATH, type ExerciseItem } from '@/data/exercises';
import { CLIP_META } from '@/data/clipMeta';
import { getThumbnailUrl } from '@/lib/thumbnails';
import { X, ChevronLeft, ChevronRight, Play, Pause, AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';

interface ExerciseModalProps {
  exercise: ExerciseItem | null;
  index: number;
  total: number;
  sex: Sex;
  onSexChange: (sex: Sex) => void;
  theme: 'dark' | 'light';
  globalPlaying: boolean;
  globalSpeed: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export default function ExerciseModal({
  exercise,
  index,
  total,
  sex,
  onSexChange,
  theme,
  globalPlaying,
  globalSpeed,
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
  const [playing, setPlaying] = useState(globalPlaying);
  const [speed, setSpeed] = useState(globalSpeed);
  const [frame, setFrame] = useState(0);
  const [frames, setFrames] = useState(1);
  const [selectedMuscle, setSelectedMuscle] = useState(0);
  const [activeMistakeId, setActiveMistakeId] = useState<string | null>(null);
  const [showWrong, setShowWrong] = useState(false);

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
    setPlaying(globalPlaying);
    setSpeed(globalSpeed);
  }, [exercise?.id, globalPlaying, globalSpeed]);

  // Single guaranteed lifecycle: create player if needed, then load clip cleanly!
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
    p.load(activeClipId, sex, shares)
      .then((ok) => {
        if (!alive) return;
        if (ok) {
          setFrames(Math.max(1, p.frames));
          p.speed = speed;
          if (playing) p.play();
          else p.pause();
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
  }, [exercise?.id, activeClipId, sex, retryTick]);

  // Dispose WebGL cleanly when modal unmounts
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
    const p = playerRef.current;
    if (!p) return;
    p.speed = speed;
    if (playing) p.play();
    else p.pause();
  }, [playing, speed]);

  useEffect(() => {
    if (!exercise) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onPrev();
      else if (e.key === 'ArrowRight') onNext();
      else if (e.code === 'Space') {
        e.preventDefault();
        setPlaying((prev) => !prev);
      }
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
            className="w-full max-w-5xl max-h-[93dvh] flex flex-col rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden"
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

            {/* Scrollable Body */}
            <div className="overflow-y-auto p-4 sm:p-6 space-y-5" data-lenis-prevent>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 id="modal-ex-title" className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
                    {exercise.name}
                  </h2>
                  <p className="mt-1.5 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
                    <span className={`w-2 h-2 rounded-full ${exercise.isWarmup ? 'bg-[var(--support)]' : 'bg-[var(--accent)]'}`} />
                    <span>
                      Targets{' '}
                      <strong className={exercise.isWarmup ? 'text-[var(--support-text)]' : 'text-[var(--accent-text)]'}>
                        {exercise.area}
                      </strong>
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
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

                  <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]" role="group" aria-label="Body model">
                    {(['male', 'female'] as Sex[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => onSexChange(s)}
                        className={`px-3 py-1 rounded-full text-xs font-medium capitalize transition ${
                          sex === s
                            ? 'bg-[var(--accent)] text-white'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-4">
                {/* Live 3D Stage */}
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden flex flex-col">
                  <div className="relative aspect-[4/3] w-full stage-surface touch-none cursor-grab active:cursor-grabbing">
                    {loading && activeClipId && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={getThumbnailUrl(activeClipId, sex)}
                        alt={exercise.name}
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                      />
                    )}
                    <canvas ref={canvasRef} className="relative w-full h-full block" />

                    {loading && (
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 flex items-center gap-2 text-[11px] font-mono-ui text-neutral-100 pointer-events-none">
                        <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                        Loading 3D…
                      </div>
                    )}

                    {loadError && !loading && (
                      <button
                        type="button"
                        onClick={() => setRetryTick((t) => t + 1)}
                        className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-[var(--accent)] text-white flex items-center gap-1.5 text-xs font-medium shadow-lg"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retry loading 3D</span>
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

                  {/* Controls & frame scrubber */}
                  <div className="p-3 border-t border-[var(--border)] bg-[var(--surface)] flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPlaying((p) => !p)}
                      className="w-8 h-8 rounded-full grid place-items-center bg-[var(--text)] text-[var(--bg)] shrink-0 hover:opacity-90 transition"
                      aria-label={playing ? 'Pause' : 'Play'}
                    >
                      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                    </button>

                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, frames - 1)}
                      value={frame}
                      aria-label="Frame scrubber"
                      onChange={(e) => {
                        setPlaying(false);
                        const f = Number(e.target.value);
                        setFrame(f);
                        playerRef.current?.seek(f);
                      }}
                      className="scrubber flex-1 min-w-[100px]"
                    />

                    <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] shrink-0">
                      {[0.5, 1, 1.5].map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setSpeed(sp)}
                          className={`px-2 py-0.5 rounded-full font-mono-ui text-[10.5px] font-semibold transition ${
                            speed === sp ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          {sp}×
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Muscles + Mistakes */}
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 flex flex-col gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Muscles Worked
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
                            <span className="font-mono-ui text-[10px] text-[var(--text-muted)] w-8 text-right">
                              {Math.round(m.share * 100)}%
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">Tap any muscle to isolate it on the 3D body.</p>
                  </div>

                  {meta?.mistakes && meta.mistakes.length > 0 && (
                    <div className="pt-3 border-t border-[var(--border)]">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          Compare Mistakes
                        </span>
                        {activeMistakeId && (
                          <button
                            type="button"
                            onClick={clearMistake}
                            className="text-[10.5px] font-mono-ui text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            Reset view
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
                                  {showWrong ? 'See good →' : 'See wrong →'}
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
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 sm:p-5 flex flex-col gap-3">
                  <div>
                    <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                      Keep in mind
                    </h3>
                    <p className="text-sm text-[var(--text)] leading-relaxed">{exercise.tip}</p>
                  </div>
                  <div className="pt-3 border-t border-[var(--border)]">
                    <span className="block font-mono-ui text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-text)] mb-1">
                      Focus cue
                    </span>
                    <p className="text-sm font-medium text-[var(--text)]">{exercise.cue}</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
