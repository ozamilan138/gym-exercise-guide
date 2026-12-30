'use client';

import { useEffect, useRef, useState } from 'react';
import { ExercisePlayer } from '@/lib/player';
import { CLIP_META } from '@/data/clipMeta';
import { BASE_PATH } from '@/data/exercises';
import { getThumbnailUrl } from '@/lib/thumbnails';

const PREVIEWS = [
  { id: 'wide-grip-lat-pulldown', label: 'Lat Pulldown' },
  { id: 'dumbbell-seated-overhead-tricep-extension', label: 'Overhead Ext' },
  { id: 'barbell-incline-bench-press', label: 'Incline Press' },
  { id: 'machine-horizontal-leg-press', label: 'Leg Press' },
];

interface Hero3DStageProps {
  theme: 'dark' | 'light';
  pausedByModal?: boolean;
  onOpenExercise: (clipId: string) => void;
}

export default function Hero3DStage({
  theme,
  pausedByModal = false,
  onOpenExercise,
}: Hero3DStageProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playerRef = useRef<ExercisePlayer | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dragged, setDragged] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);

  const current = PREVIEWS[activeIdx];
  const posterUrl = getThumbnailUrl(current.id, 'male');
  const shouldPlay = inView && tabVisible && !pausedByModal;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const p = new ExercisePlayer(canvas, {
      data: `${BASE_PATH}/data`,
      accent: theme === 'light' ? 0xdc3f2e : 0xff4d3d,
      background: null,
    });
    playerRef.current = p;
    const onDown = () => setDragged(true);
    canvas.addEventListener('pointerdown', onDown, { passive: true });
    return () => {
      canvas.removeEventListener('pointerdown', onDown);
      p.dispose();
      playerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    playerRef.current?.setColors(theme === 'light' ? 0xdc3f2e : 0xff4d3d, null);
  }, [theme]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    if (shouldPlay) p.play();
    else p.pause();
  }, [shouldPlay]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    let alive = true;
    setLoading(true);
    const shares = CLIP_META[current.id]?.muscles.map((m) => m.share) ?? [1];
    p.load(current.id, 'male', shares)
      .then((ok) => {
        if (alive && ok && !shouldPlay) p.pause();
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id]);

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={wrapRef}
        onDoubleClick={() => onOpenExercise(current.id)}
        className="relative h-[340px] sm:h-[400px] rounded-3xl border border-[var(--border)] stage-surface overflow-hidden touch-none cursor-grab active:cursor-grabbing"
      >
        {loading && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt={current.label}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />
        )}
        <canvas ref={canvasRef} className="relative w-full h-full block" />
        <div
          className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10.5px] font-mono-ui tracking-wide whitespace-nowrap border backdrop-blur-md transition-opacity duration-300 ${
            dragged ? 'opacity-0' : 'opacity-100'
          } ${
            theme === 'light'
              ? 'bg-white/85 border-black/10 text-neutral-800'
              : 'bg-black/55 border-white/15 text-neutral-100'
          }`}
        >
          Drag to rotate 360°
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {PREVIEWS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveIdx(i)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              i === activeIdx
                ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--border-glow)]'
                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
