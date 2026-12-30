'use client';

import type { ExerciseItem } from '@/data/exercises';
import { getThumbnailUrl, prefetchClip } from '@/lib/thumbnails';

interface ExerciseCardProps {
  exercise: ExerciseItem;
  onOpen: (exercise: ExerciseItem) => void;
  compact?: boolean;
  dose?: string;
}

export default function ExerciseCard({ exercise, onOpen, compact = false, dose }: ExerciseCardProps) {
  const thumbUrl = getThumbnailUrl(exercise.clipId, 'male');
  const handlePrefetch = () => prefetchClip(exercise.clipId, 'male');

  if (compact) {
    return (
      <button
        type="button"
        onMouseEnter={handlePrefetch}
        onTouchStart={handlePrefetch}
        onClick={() => onOpen(exercise)}
        className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 p-1.5 sm:pr-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--support)] hover:-translate-y-0.5 transition text-left"
      >
        <div className="w-full sm:w-14 aspect-[4/3] sm:h-11 rounded-lg overflow-hidden stage-surface shrink-0">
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
      <div className="aspect-[4/3] w-full stage-surface border-b border-[var(--border)] overflow-hidden p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={thumbUrl}
          alt={exercise.name}
          width={480}
          height={360}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </div>

      <div className="p-4 flex flex-col gap-1.5">
        <span
          className={`self-start px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
            exercise.isWarmup
              ? 'bg-[var(--support-soft)] text-[var(--support-text)]'
              : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
          }`}
        >
          {exercise.area}
        </span>
        <h3 className="font-display text-base font-semibold tracking-tight leading-snug">
          {exercise.name}
        </h3>
      </div>
    </button>
  );
}
