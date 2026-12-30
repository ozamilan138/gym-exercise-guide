'use client';

import type { Sex } from '@/lib/player';
import type { ExerciseItem } from '@/data/exercises';
import { CLIP_META } from '@/data/clipMeta';
import { getThumbnailUrl, prefetchClip } from '@/lib/thumbnails';

interface ExerciseCardProps {
  exercise: ExerciseItem;
  sex: Sex;
  theme: 'dark' | 'light';
  onOpen: (exercise: ExerciseItem) => void;
  compact?: boolean;
  dose?: string;
}

export default function ExerciseCard({ exercise, sex, theme, onOpen, compact = false, dose }: ExerciseCardProps) {
  const thumbUrl = getThumbnailUrl(exercise.clipId, sex);
  const meta = CLIP_META[exercise.clipId];
  const mistakeCount = meta?.mistakes.length ?? 0;

  const handlePrefetch = () => prefetchClip(exercise.clipId, sex);

  if (compact) {
    return (
      <button
        type="button"
        onMouseEnter={handlePrefetch}
        onTouchStart={handlePrefetch}
        onClick={() => onOpen(exercise)}
        className="group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 p-1.5 sm:pr-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--support)] hover:-translate-y-0.5 transition text-left"
      >
        <div className="w-full sm:w-16 aspect-[4/3] sm:h-12 rounded-lg overflow-hidden stage-surface border border-[var(--border)] shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbUrl}
            alt={exercise.name}
            width={480}
            height={360}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="min-w-0 px-1 sm:px-0">
          <div className="text-[11.5px] sm:text-xs font-semibold leading-snug text-[var(--text)] truncate">
            {exercise.name}
          </div>
          {dose && <div className="font-mono-ui text-[10px] text-[var(--support-text)]">{dose}</div>}
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-exercise-id={exercise.id}
      onMouseEnter={handlePrefetch}
      onTouchStart={handlePrefetch}
      onClick={() => onOpen(exercise)}
      className="exercise-card group flex flex-col text-left rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden transition duration-200 hover:-translate-y-1 hover:border-[var(--border-glow)] hover:shadow-xl"
    >
      <div className="relative aspect-[4/3] w-full stage-surface border-b border-[var(--border)] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumbUrl}
          alt={`3D preview of ${exercise.name}`}
          width={480}
          height={360}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
        />

        <span
          className={`absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-mono-ui text-[9.5px] font-semibold border backdrop-blur-md ${
            theme === 'light'
              ? 'bg-white/88 border-black/10 text-neutral-900'
              : 'bg-black/60 border-white/15 text-neutral-100'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${exercise.isWarmup ? 'bg-[var(--support)]' : 'bg-[var(--accent)]'}`} />
          360° 3D
        </span>

        {mistakeCount > 0 && !exercise.isWarmup && (
          <span
            className={`absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-full font-mono-ui text-[9.5px] font-medium border backdrop-blur-md ${
              theme === 'light'
                ? 'bg-white/88 border-black/10 text-neutral-700'
                : 'bg-black/60 border-white/12 text-neutral-300'
            }`}
          >
            {mistakeCount} mistake{mistakeCount === 1 ? '' : 's'} to compare
          </span>
        )}
      </div>

      <div className="p-4 flex flex-col gap-1.5 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              exercise.isWarmup
                ? 'bg-[var(--support-soft)] text-[var(--support-text)]'
                : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
            }`}
          >
            {exercise.area}
          </span>
          <span className="font-mono-ui text-[10.5px] text-[var(--accent-text)] opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition">
            Open 3D →
          </span>
        </div>
        <h3 className="font-display text-base font-semibold tracking-tight leading-snug">{exercise.name}</h3>
        <p className="text-[12.5px] text-[var(--text-secondary)] leading-relaxed">{exercise.cue}</p>
      </div>
    </button>
  );
}
