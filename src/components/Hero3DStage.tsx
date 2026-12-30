'use client';

import { useEffect, useRef, useState } from 'react';
import { ExercisePlayer, type Sex } from '@/lib/player';
import { CLIP_META } from '@/data/clipMeta';
import { BASE_PATH } from '@/data/exercises';
import { getThumbnailUrl } from '@/lib/thumbnails';
import { Rotate3D } from 'lucide-react';

const PREVIEWS = [
  { id: 'wide-grip-lat-pulldown', label: 'Lat Pulldown', title: 'Wide-grip lat pulldown' },
  { id: 'dumbbell-seated-overhead-tricep-extension', label: 'Overhead Ext', title: 'Overhead dumbbell extension' },
  { id: 'barbell-incline-bench-press', label: 'Incline Press', title: 'Incline bench press' },
  { id: 'machine-horizontal-leg-press', label: 'Leg Press', title: 'Seated leg press' },
];

interface Hero3DStageProps {
  sex: Sex;
  theme: 'dark' | 'light';
  playing: boolean;
  speed: number;
  pausedByModal?: boolean;
  onOpenExercise: (clipId: string) => void;
}

export default function Hero3DStage({
  sex,
  theme,
  playing,
  speed,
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
  const posterUrl = getThumbnailUrl(current.id, sex);
  const shouldPlay = playing && inView && tabVisible && !pausedByModal;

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

  // Automatically pause Hero WebGL when scrolled off-screen to keep scrolling silky smooth!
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

  // Pause cleanly when browser tab is backgrounded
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
    p.speed = speed;
    if (shouldPlay) p.play();
    else p.pause();
  }, [shouldPlay, speed]);

  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    let alive = true;
    setLoading(true);
    const shares = CLIP_META[current.id]?.muscles.map((m) => m.share) ?? [1];
    p.load(current.id, sex, shares)
      .then((ok) => {
        if (alive && ok) {
          p.speed = speed;
          if (!shouldPlay) p.pause();
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.id, sex]);

  return (
    <div className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden shadow-2xl">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono-ui text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--border-glow)]">
            3D
          </span>
          <span className="text-sm font-semibold truncate">{current.title}</span>
        </div>
        <button
          type="button"
          onClick={() => onOpenExercise(current.id)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono-ui font-medium border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-glow)] transition"
        >
          <Rotate3D className="w-3.5 h-3.5" />
          <span>Inspect</span>
        </button>
      </div>

      <div ref={wrapRef} className="relative h-[340px] sm:h-[380px] stage-surface touch-none cursor-grab active:cursor-grabbing">
        {/* Instant pre-baked poster prevents blank flash while WebGL clip loads */}
        {loading && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={posterUrl}
            alt={current.title}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none"
          />
        )}
        <canvas ref={canvasRef} className="relative w-full h-full block" />
        <div
          className={`pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-mono-ui tracking-wide whitespace-nowrap border backdrop-blur-md transition-opacity duration-300 ${
            dragged ? 'opacity-0' : 'opacity-100'
          } ${
            theme === 'light'
              ? 'bg-white/85 border-black/10 text-neutral-800'
              : 'bg-black/55 border-white/15 text-neutral-100'
          }`}
        >
          Drag to rotate 360° · Scroll/pinch to zoom
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2.5 border-t border-[var(--border)] bg-[var(--surface-subtle)]">
        {PREVIEWS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveIdx(i)}
            className={`px-2 py-1.5 rounded-lg text-[11.5px] font-medium truncate border transition ${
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
