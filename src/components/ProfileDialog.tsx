'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, LogOut, Calendar, Dumbbell, CheckCircle2, Download, Check, MessageSquare, Inbox } from 'lucide-react';
import { DAYS_META, formatReadableDate, type WeightUnit, type WorkoutLog } from '@/data/defaultSplit';
import { convertWeight } from '@/lib/coach';
import { getSupabase } from '@/lib/supabase';
import type { TrackerController } from '@/hooks/useTracker';
import { usePwaInstall } from '@/components/PwaManager';
import NumberStepper from '@/components/NumberStepper';

interface ProfileDialogProps {
  open: boolean;
  tracker: TrackerController;
  isAdmin?: boolean;
  openFeedbackCount?: number;
  onClose: () => void;
  onOpenTracker: () => void;
  onOpenFeedback?: () => void;
  onOpenAdminFeedback?: () => void;
}

export default function ProfileDialog({
  open,
  tracker,
  isAdmin = false,
  openFeedbackCount = 0,
  onClose,
  onOpenTracker,
  onOpenFeedback,
  onOpenAdminFeedback,
}: ProfileDialogProps) {
  const { userEmail, logs, plan, unit, defaultSets, bodyWeightKg, syncing, savePlan, handleSignedOut } = tracker;
  const { canInstall, isInstalled, isIos, promptInstall } = usePwaInstall();
  const [busy, setBusy] = useState(false);
  const [bwDraft, setBwDraft] = useState('');
  const [bwSaved, setBwSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (bodyWeightKg !== null) {
      const displayVal = unit === 'lb' ? Math.round(convertWeight(bodyWeightKg, 'kg', 'lb') * 10) / 10 : bodyWeightKg;
      setBwDraft(String(displayVal));
    } else {
      setBwDraft('');
    }
    setBwSaved(false);
  }, [open, bodyWeightKg, unit]);

  const handleSaveBodyWeight = async () => {
    const num = Number(bwDraft);
    if (!bwDraft.trim() || !Number.isFinite(num)) {
      await savePlan(plan, unit, defaultSets, null);
      setBwSaved(true);
      window.setTimeout(() => setBwSaved(false), 1500);
      return;
    }
    const kg = unit === 'lb' ? convertWeight(num, 'lb', 'kg') : num;
    const clamped = Math.min(350, Math.max(20, Math.round(kg * 10) / 10));
    await savePlan(plan, unit, defaultSets, clamped);
    setBwSaved(true);
    window.setTimeout(() => setBwSaved(false), 1500);
  };

  const initial = (userEmail?.trim()[0] ?? 'U').toUpperCase();

  const stats = useMemo(() => {
    const byDate = new Map<string, WorkoutLog[]>();
    for (const l of logs) {
      const list = byDate.get(l.log_date) ?? [];
      list.push(l);
      byDate.set(l.log_date, list);
    }
    const recent = Array.from(byDate.entries())
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, 3);
    const activeDays = DAYS_META.filter((d) => plan[d.key].items.length > 0).length;

    return {
      workouts: byDate.size,
      entries: logs.length,
      activeDays,
      recent,
    };
  }, [logs, plan]);

  const handleUnitChange = (nextUnit: WeightUnit) => {
    if (nextUnit === unit) return;
    savePlan(plan, nextUnit);
  };

  const handleSignOut = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
    handleSignedOut();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && userEmail && (
        <motion.div
          key="profile-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="profile-card"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-dialog-title"
            className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-2xl space-y-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-[var(--accent-soft)] border border-[var(--border-glow)] grid place-items-center font-display text-lg font-bold text-[var(--accent-text)] shrink-0">
                  {initial}
                </div>
                <div className="min-w-0">
                  <h2 id="profile-dialog-title" className="font-display text-base font-bold leading-tight">
                    Your Profile
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] truncate">{userEmail}</p>
                  <div className="mt-1 inline-flex items-center gap-1.5 text-[10.5px] font-mono-ui text-[var(--good)]">
                    <span className={`w-1.5 h-1.5 rounded-full ${syncing ? 'bg-[var(--support)] animate-pulse' : 'bg-[var(--good)]'}`} />
                    <span>{syncing ? 'Syncing…' : 'Synced'}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full grid place-items-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Compact Stats */}
            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center">
                <Calendar className="w-3.5 h-3.5 mx-auto mb-1 text-[var(--accent-text)]" />
                <div className="font-display text-lg font-bold leading-none">{stats.workouts}</div>
                <div className="text-[10px] font-mono-ui text-[var(--text-muted)] mt-1">Days</div>
              </div>
              <div className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center">
                <Dumbbell className="w-3.5 h-3.5 mx-auto mb-1 text-[var(--accent-text)]" />
                <div className="font-display text-lg font-bold leading-none">{stats.entries}</div>
                <div className="text-[10px] font-mono-ui text-[var(--text-muted)] mt-1">Logs</div>
              </div>
              <div className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center">
                <CheckCircle2 className="w-3.5 h-3.5 mx-auto mb-1 text-[var(--good)]" />
                <div className="font-display text-lg font-bold leading-none">{stats.activeDays}/7</div>
                <div className="text-[10px] font-mono-ui text-[var(--text-muted)] mt-1">Split</div>
              </div>
            </div>

            {/* Weight unit & Default sets settings */}
            <div className="space-y-2">
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Weight unit</span>
                <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-medium">
                  {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleUnitChange(u)}
                      className={`px-3 h-7 rounded-full transition ${
                        unit === u ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                <span className="text-xs font-medium text-[var(--text-secondary)]">Default sets</span>
                <div className="inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-medium">
                  {[2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        if (n !== defaultSets) savePlan(plan, unit, n);
                      }}
                      className={`w-7 h-7 rounded-full transition ${
                        defaultSets === n ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-2">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[var(--text-secondary)]">Body weight</div>
                    <div className="text-[10.5px] text-[var(--text-muted)]">
                      For estimated calories only.
                    </div>
                  </div>
                  <div className="flex items-end gap-1.5">
                    <NumberStepper
                      label={unit}
                      value={bwDraft}
                      step={unit === 'lb' ? 1 : 0.5}
                      min={20}
                      max={unit === 'lb' ? 770 : 350}
                      decimal
                      placeholder={unit === 'lb' ? '160' : '70'}
                      ariaLabel="Body weight"
                      widthClass="w-[104px]"
                      onChange={(val) => {
                        setBwDraft(val);
                        setBwSaved(false);
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleSaveBodyWeight}
                      aria-label="Save body weight"
                      className={`h-11 sm:h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1 transition shrink-0 ${
                        bwSaved
                          ? 'bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)]/40'
                          : 'bg-[var(--accent)] text-white hover:opacity-90'
                      }`}
                    >
                      {bwSaved ? <Check className="w-3.5 h-3.5" /> : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent activity */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent activity
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTracker();
                  }}
                  className="text-[11px] font-medium text-[var(--accent-text)] hover:underline"
                >
                  Open tracker
                </button>
              </div>
              {stats.recent.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] px-1">No workouts logged yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {stats.recent.map(([date, entries]) => (
                    <div
                      key={date}
                      className="flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-xs"
                    >
                      <span className="font-medium text-[var(--text)]">
                        {formatReadableDate(date)}
                      </span>
                      <span className="font-mono-ui text-[11px] text-[var(--text-secondary)]">
                        {entries.length} {entries.length === 1 ? 'exercise' : 'exercises'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Install as phone app */}
            {!isInstalled && (canInstall || isIos) && (
              <div className="px-3 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-2">
                {canInstall ? (
                  <>
                    <span className="text-xs font-medium text-[var(--text-secondary)]">Use as phone app</span>
                    <button
                      type="button"
                      onClick={() => promptInstall()}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--accent)] text-white text-xs font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Install</span>
                    </button>
                  </>
                ) : (
                  <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                    To install on iPhone, tap Share and then Add to Home Screen.
                  </p>
                )}
              </div>
            )}

            {/* Feedback & Admin Inbox */}
            {(onOpenFeedback || (isAdmin && onOpenAdminFeedback)) && (
              <div className="space-y-2">
                {onOpenFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFeedback();
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] flex items-center justify-between hover:border-[var(--border-strong)] transition"
                  >
                    <span className="inline-flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[var(--accent-text)]" />
                      <span>Send feedback</span>
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">Idea or issue</span>
                  </button>
                )}

                {isAdmin && onOpenAdminFeedback && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdminFeedback();
                    }}
                    className="w-full h-10 px-3 rounded-xl border border-[var(--border-glow)] bg-[var(--accent-soft)] text-xs font-semibold text-[var(--accent-text)] flex items-center justify-between hover:opacity-90 transition"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Inbox className="w-4 h-4" />
                      <span>Feedback Inbox</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--accent)] text-white text-[10.5px] font-mono-ui leading-none">
                      {openFeedbackCount} open
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Sign out */}
            <button
              type="button"
              disabled={busy}
              onClick={handleSignOut}
              className="w-full h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--text)] flex items-center justify-center gap-2 hover:border-[var(--accent)] transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
