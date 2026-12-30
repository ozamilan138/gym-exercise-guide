'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  getDayKeyForDate,
  getTodayISO,
  type WeekPlan,
  type WorkoutLog,
} from '@/data/defaultSplit';

interface WorkoutCalendarProps {
  selectedDate: string;
  logs: WorkoutLog[];
  plan: WeekPlan;
  onSelectDate: (isoDate: string) => void;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function toISO(year: number, monthIdx: number, day: number): string {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function WorkoutCalendar({
  selectedDate,
  logs,
  plan,
  onSelectDate,
}: WorkoutCalendarProps) {
  const [viewYear, setViewYear] = useState(() => Number(selectedDate.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(selectedDate.slice(5, 7)) - 1);

  const todayISO = getTodayISO();

  const { loggedDates, earliestLogDate } = useMemo(() => {
    const counts = new Map<string, number>();
    let earliest: string | null = null;
    for (const l of logs) {
      counts.set(l.log_date, (counts.get(l.log_date) ?? 0) + 1);
      if (!earliest || l.log_date < earliest) earliest = l.log_date;
    }
    return { loggedDates: counts, earliestLogDate: earliest };
  }, [logs]);

  const { cells, presentCount, leaveCount, monthLabel } = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7;

    const grid: Array<{
      iso: string;
      day: number;
      status: 'present' | 'leave' | 'rest' | 'upcoming';
      count: number;
    } | null> = [];

    for (let i = 0; i < startOffset; i++) grid.push(null);

    let present = 0;
    let leave = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const iso = toISO(viewYear, viewMonth, d);
      const count = loggedDates.get(iso) ?? 0;
      const dayKey = getDayKeyForDate(iso);
      const isScheduled = plan[dayKey].items.length > 0;

      let status: 'present' | 'leave' | 'rest' | 'upcoming' = 'upcoming';
      if (count > 0) {
        status = 'present';
        present += 1;
      } else if (!isScheduled) {
        status = 'rest';
      } else if (iso < todayISO && earliestLogDate && iso >= earliestLogDate) {
        status = 'leave';
        leave += 1;
      }

      grid.push({ iso, day: d, status, count });
    }

    const label = first.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
    return { cells: grid, presentCount: present, leaveCount: leave, monthLabel: label };
  }, [viewYear, viewMonth, loggedDates, plan, todayISO, earliestLogDate]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToToday = () => {
    setViewYear(Number(todayISO.slice(0, 4)));
    setViewMonth(Number(todayISO.slice(5, 7)) - 1);
    onSelectDate(todayISO);
  };

  return (
    <div className="p-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] space-y-3.5">
      {/* Compact Month Switcher */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="w-7 h-7 rounded-full grid place-items-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="font-display text-sm font-bold min-w-[92px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="w-7 h-7 rounded-full grid place-items-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {selectedDate !== todayISO && (
          <button
            type="button"
            onClick={jumpToToday}
            className="px-2.5 h-6 rounded-full text-[10.5px] font-semibold bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--border-glow)]"
          >
            Today
          </button>
        )}
      </div>

      {/* Present / Leave summary strip */}
      <div className="grid grid-cols-2 gap-2">
        <div className="px-2.5 py-2 rounded-xl border border-[var(--good)]/20 bg-[var(--good-soft)] flex items-center justify-between">
          <span className="text-[10.5px] font-mono-ui text-[var(--good)]">Present</span>
          <span className="font-display text-sm font-bold text-[var(--good)]">{presentCount}</span>
        </div>
        <div className="px-2.5 py-2 rounded-xl border border-[var(--bad)]/20 bg-[var(--bad-soft)] flex items-center justify-between">
          <span className="text-[10.5px] font-mono-ui text-[var(--bad)]">Leave</span>
          <span className="font-display text-sm font-bold text-[var(--bad)]">{leaveCount}</span>
        </div>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 text-center pt-0.5">
        {WEEKDAYS.map((wd, i) => (
          <div
            key={`${wd}-${i}`}
            className="text-[10px] font-mono-ui font-semibold text-[var(--text-muted)]"
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Compact Square Date Grid */}
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`empty-${idx}`} className="h-9" />;
          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayISO;

          const baseStyle = isSelected
            ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
            : cell.status === 'present'
              ? 'bg-[var(--good-soft)] text-[var(--good)] border-[var(--good)]/30 hover:border-[var(--good)]'
              : cell.status === 'leave'
                ? 'bg-[var(--bad-soft)] text-[var(--bad)] border-[var(--bad)]/30 hover:border-[var(--bad)]'
                : cell.status === 'rest'
                  ? 'bg-transparent text-[var(--text-muted)] border-transparent hover:border-[var(--border)]'
                  : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--border-strong)]';

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso)}
              title={
                cell.status === 'present'
                  ? `${cell.iso} — Present (${cell.count} logged)`
                  : cell.status === 'leave'
                    ? `${cell.iso} — Leave`
                    : cell.status === 'rest'
                      ? `${cell.iso} — Rest day`
                      : cell.iso
              }
              aria-label={`${cell.iso} ${cell.status}`}
              className={`relative h-9 rounded-lg border flex items-center justify-center transition ${baseStyle} ${
                isToday && !isSelected ? 'ring-1 ring-[var(--accent)]' : ''
              }`}
            >
              <span className="text-[11.5px] font-semibold leading-none">{cell.day}</span>
              {(cell.status === 'present' || cell.status === 'leave') && (
                <span
                  className={`absolute bottom-1 w-1 h-1 rounded-full ${
                    isSelected
                      ? 'bg-white'
                      : cell.status === 'present'
                        ? 'bg-[var(--good)]'
                        : 'bg-[var(--bad)]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tiny Legend */}
      <div className="pt-1 flex items-center justify-between text-[10px] font-mono-ui text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--good)]" /> Logged
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--bad)]" /> Missed
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--border-strong)]" /> Rest
        </span>
      </div>
    </div>
  );
}
