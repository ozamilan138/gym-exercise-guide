'use client';

import { Minus, Plus } from 'lucide-react';

interface NumberStepperProps {
  label: string;
  value: string;
  step: number;
  min?: number;
  max?: number;
  decimal?: boolean;
  placeholder?: string;
  ariaLabel: string;
  widthClass?: string;
  onChange: (next: string) => void;
}

function roundClean(num: number): number {
  return Math.round(num * 100) / 100;
}

export default function NumberStepper({
  label,
  value,
  step,
  min = 0,
  max = 9999,
  decimal = false,
  placeholder = '0',
  ariaLabel,
  widthClass = 'w-[116px] sm:w-[104px]',
  onChange,
}: NumberStepperProps) {
  const currentNum = Number(value);
  const safeNum = Number.isFinite(currentNum) ? currentNum : min;

  const bump = (delta: number) => {
    const next = Math.min(max, Math.max(min, roundClean(safeNum + delta)));
    onChange(String(next));
  };

  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">
        {label}
      </span>
      <div
        className={`flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] overflow-hidden h-11 sm:h-9 focus-within:border-[var(--accent)] transition ${widthClass}`}
      >
        <button
          type="button"
          onClick={() => bump(-step)}
          disabled={safeNum <= min}
          aria-label={`Decrease ${ariaLabel}`}
          className="w-7 h-full grid place-items-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-white/[0.06] active:bg-white/[0.12] disabled:opacity-30 shrink-0 transition"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <input
          type="number"
          inputMode={decimal ? 'decimal' : 'numeric'}
          min={min}
          max={max}
          step="any"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          aria-label={ariaLabel}
          className="no-spin flex-1 min-w-0 h-full bg-transparent text-[15px] sm:text-sm font-semibold tabular-nums text-center text-[var(--text)] focus:outline-none px-0.5"
        />

        <button
          type="button"
          onClick={() => bump(step)}
          disabled={safeNum >= max}
          aria-label={`Increase ${ariaLabel}`}
          className="w-7 h-full grid place-items-center text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-white/[0.06] active:bg-white/[0.12] disabled:opacity-30 shrink-0 transition"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
