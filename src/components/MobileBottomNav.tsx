'use client';

import { Dumbbell, CalendarCheck2, Flame, User } from 'lucide-react';

interface MobileBottomNavProps {
  view: 'guide' | 'calisthenics' | 'tracker';
  userEmail: string | null;
  onSelectView: (next: 'guide' | 'calisthenics' | 'tracker') => void;
  onOpenAccount: () => void;
}

export default function MobileBottomNav({
  view,
  userEmail,
  onSelectView,
  onOpenAccount,
}: MobileBottomNavProps) {
  const initial = userEmail ? userEmail.trim()[0].toUpperCase() : null;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-16">
        <button
          type="button"
          onClick={() => onSelectView('guide')}
          aria-current={view === 'guide' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            view === 'guide' ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <Dumbbell className="w-5 h-5" />
          <span>Guide</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('calisthenics')}
          aria-current={view === 'calisthenics' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            view === 'calisthenics' ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <Flame className="w-5 h-5" />
          <span>Skills</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectView('tracker')}
          aria-current={view === 'tracker' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition ${
            view === 'tracker' ? 'text-[var(--accent-text)]' : 'text-[var(--text-secondary)]'
          }`}
        >
          <CalendarCheck2 className="w-5 h-5" />
          <span>Tracker</span>
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          className="flex flex-col items-center justify-center gap-1 text-[11px] font-medium text-[var(--text-secondary)] transition"
        >
          {initial ? (
            <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] border border-[var(--border-glow)] grid place-items-center text-[11px] font-display font-bold text-[var(--accent-text)]">
              {initial}
            </span>
          ) : (
            <User className="w-5 h-5" />
          )}
          <span>{initial ? 'Profile' : 'Sign in'}</span>
        </button>
      </div>
    </nav>
  );
}
