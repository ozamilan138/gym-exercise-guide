'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, RotateCcw, Sparkles, X } from 'lucide-react';
import { ExercisePlayer } from '@/lib/player';
import { getTierMeta, type CaliSkill } from '@/data/calisthenics';
import { BASE_PATH } from '@/data/exercises';
import { CLIP_META } from '@/data/clipMeta';
import { getTodayISO } from '@/data/defaultSplit';
import { getThumbnailUrl } from '@/lib/thumbnails';
import { evaluateSkill, formatCaliValue, type CaliLog } from '@/lib/caliCoach';
import CalisthenicsSilhouette from '@/components/CalisthenicsSilhouette';
import NumberStepper from '@/components/NumberStepper';

interface CaliSkillModalProps {
  skill: CaliSkill | null;
  logs: CaliLog[];
  theme: 'dark' | 'light';
  isActiveFocus: boolean;
  isCompleted?: boolean;
  onSetFocus: (skillId: string) => void;
  onSaveLog: (skillId: string, date: string, sets: number, value: number) => void;
  onToggleComplete?: (skillId: string) => void;
  onLevelUp: (nextSkillId: string) => void;
  onClose: () => void;
}

export default function CaliSkillModal({
  skill,
  logs,
  theme,
  isActiveFocus,
  isCompleted = false,
  onSetFocus,
  onSaveLog,
  onToggleComplete,
  onLevelUp,
  onClose,
}: CaliSkillModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef<ExercisePlayer | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const [frame, setFrame] = useState(0);
  const [frames, setFrames] = useState(1);

  const [sets, setSets] = useState('3');
  const [value, setValue] = useState('');
  const [savedFlash, setSavedFlash] = useState(false);

  const activeClipId = skill?.clipId ?? null;

  useEffect(() => {
    if (!skill) return;
    const ev = evaluateSkill(skill, logs);
    setSets(String(ev.latestLog?.sets ?? skill.targetSets));
    setValue(String(ev.latestLog?.value ?? Math.max(1, Math.round(skill.targetValue * 0.6))));
    setSavedFlash(false);
    setLoadError(false);
  }, [skill?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-start live 3D playback immediately whenever a skill with a 3D clip opens
  useEffect(() => {
    if (!skill || !activeClipId) {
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
      });
    }

    const p = playerRef.current;
    let alive = true;
    setLoading(true);
    setLoadError(false);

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
  }, [skill?.id, activeClipId, retryTick]);

  useEffect(() => {
    return () => {
      playerRef.current?.dispose();
      playerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!skill) {
      playerRef.current?.dispose();
      playerRef.current = null;
      return;
    }
    playerRef.current?.setColors(theme === 'light' ? 0xdc3f2e : 0xff4d3d, null);
  }, [theme, skill]);

  useEffect(() => {
    if (!skill) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [skill, onClose]);

  const handleSave = () => {
    if (!skill) return;
    const nSets = Math.min(20, Math.max(1, Math.round(Number(sets) || skill.targetSets)));
    const nVal = Math.min(600, Math.max(1, Math.round(Number(value) || 1)));
    onSaveLog(skill.id, getTodayISO(), nSets, nVal);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  return (
    <AnimatePresence>
      {skill && (() => {
        const tier = getTierMeta(skill.tier);
        const ev = evaluateSkill(skill, logs);

        return (
          <motion.div
            key="cali-modal-bg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            data-lenis-prevent
            className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md overflow-y-auto"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <motion.div
              key="cali-modal-card"
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              role="dialog"
              aria-modal="true"
              className="w-full max-w-2xl max-h-[94dvh] flex flex-col rounded-3xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden"
            >
              {/* Top bar */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface)] shrink-0">
                <div className="flex items-center gap-2.5">
                  <span className={`w-7 h-7 rounded-lg grid place-items-center font-display text-sm font-bold ${tier.badgeBg} ${tier.badgeText}`}>
                    {tier.tier}
                  </span>
                  <span className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {tier.title}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {onToggleComplete && (
                    <button
                      type="button"
                      onClick={() => onToggleComplete(skill.id)}
                      className={`h-8 px-3 rounded-full border text-xs font-semibold inline-flex items-center gap-1 transition ${
                        isCompleted || ev.status === 'ready'
                          ? 'border-[var(--good)]/50 bg-[var(--good-soft)] text-[var(--good)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--good)]'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isCompleted || ev.status === 'ready' ? 'Done' : 'Mark done'}</span>
                    </button>
                  )}
                  {!isActiveFocus && (
                    <button
                      type="button"
                      onClick={() => onSetFocus(skill.id)}
                      className="h-8 px-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] transition"
                    >
                      Set active focus
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="w-9 h-9 rounded-full grid place-items-center border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-y-auto p-5 space-y-5" data-lenis-prevent>
                {/* Live 3D Stage (auto-plays immediately) or crisp silhouette pose */}
                {activeClipId ? (
                  <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden flex flex-col">
                    <div className="relative aspect-[4/3] w-full stage-surface touch-none cursor-grab active:cursor-grabbing">
                      {loading && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getThumbnailUrl(activeClipId, 'male')}
                          alt={skill.name}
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
                          <span>Retry</span>
                        </button>
                      )}
                    </div>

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
                ) : skill.renderUrl ? (
                  <div className="relative aspect-[4/3] w-full rounded-2xl border border-[var(--border-strong)] bg-[#0d1017] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={skill.renderUrl}
                      alt={skill.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[10.5px] font-mono-ui text-neutral-200 whitespace-nowrap">
                      3D render · target form
                    </span>
                  </div>
                ) : (
                  <div className="relative aspect-[16/10] w-full rounded-2xl border border-[var(--border-strong)] stage-surface overflow-hidden grid place-items-center p-4">
                    {skill.poseKey && (
                      <CalisthenicsSilhouette pose={skill.poseKey} className="w-full h-full max-w-[340px]" />
                    )}
                    <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 border border-white/10 text-[10.5px] font-mono-ui text-neutral-300 whitespace-nowrap">
                      Pose guide · render pending
                    </span>
                  </div>
                )}

                {/* Title + standard */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight">{skill.name}</h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-0.5">{skill.cue}</p>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-right">
                    <div className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)]">Target</div>
                    <div className="text-xs font-mono-ui font-bold text-[var(--text)]">{skill.standardLabel}</div>
                  </div>
                </div>

                {/* Coach verdict */}
                <div
                  className={`rounded-2xl border p-3.5 space-y-2 ${
                    ev.status === 'ready'
                      ? 'border-[var(--good)]/40 bg-[var(--good-soft)]'
                      : 'border-[var(--border-glow)] bg-[var(--accent-soft)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${ev.status === 'ready' ? 'text-[var(--good)]' : 'text-[var(--accent-text)]'}`}>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{ev.headline}</span>
                    </div>
                    <span className="font-mono-ui text-[11px] text-[var(--text-secondary)]">
                      Days: {ev.distinctDays}/{skill.minDays} · Best: {ev.bestValue > 0 ? formatCaliValue(ev.bestValue, skill.metric) : '—'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                    {ev.coachMessage}
                  </p>
                  {ev.status === 'ready' && ev.nextSkill && (
                    <button
                      type="button"
                      onClick={() => {
                        onLevelUp(ev.nextSkill!.id);
                        onClose();
                      }}
                      className="h-9 px-4 rounded-xl bg-[var(--good)] text-neutral-950 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>Move to {ev.nextSkill.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Quick log today bar */}
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                    <div className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--accent-text)]">
                      Log today
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      Saves to your Calisthenics tracker.
                    </div>
                  </div>
                  <div className="flex items-end gap-2 flex-wrap">
                    <NumberStepper
                      label="Sets"
                      value={sets}
                      step={1}
                      min={1}
                      max={20}
                      ariaLabel="Skill sets"
                      widthClass="w-[100px] sm:w-[96px]"
                      onChange={setSets}
                    />
                    <NumberStepper
                      label={skill.metric === 'sec' ? 'Sec' : 'Reps'}
                      value={value}
                      step={skill.metric === 'sec' ? 5 : 1}
                      min={1}
                      max={600}
                      ariaLabel="Skill reps or seconds"
                      widthClass="w-[112px] sm:w-[106px]"
                      onChange={setValue}
                    />
                    <button
                      type="button"
                      onClick={handleSave}
                      className={`h-11 sm:h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition shrink-0 ${
                        savedFlash
                          ? 'bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)]/40'
                          : 'bg-[var(--accent)] text-white hover:opacity-90'
                      }`}
                    >
                      {savedFlash ? <Check className="w-4 h-4" /> : 'Save'}
                    </button>
                  </div>
                </div>

                {/* Steps + Tip */}
                <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-4">
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                    <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2.5">
                      How to do it
                    </h3>
                    <ol className="space-y-1.5 pl-5 list-decimal text-sm text-[var(--text)]">
                      {skill.steps.map((s) => (
                        <li key={s} className="leading-relaxed marker:text-[var(--accent)] marker:font-semibold">
                          {s}
                        </li>
                      ))}
                    </ol>
                  </div>
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
                    <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                      Trainer tip
                    </h3>
                    <p className="text-sm text-[var(--text)] leading-relaxed">{skill.tip}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        );
      })()}
    </AnimatePresence>
  );
}
