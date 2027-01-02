'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bug, Check, Lightbulb, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import {
  deleteFeedbackItem,
  fetchAllFeedback,
  updateFeedbackStatus,
  type FeedbackItem,
  type FeedbackStatus,
} from '@/lib/feedbackStore';

interface AdminFeedbackDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenCountChange?: (count: number) => void;
}

function formatStamp(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminFeedbackDialog({
  open,
  onClose,
  onOpenCountChange,
}: AdminFeedbackDialogProps) {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [filter, setFilter] = useState<'all' | FeedbackStatus>('open');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchAllFeedback();
    setLoading(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setItems(res.items);
    onOpenCountChange?.(res.items.filter((i) => i.status === 'open').length);
  }, [onOpenCountChange]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const counts = useMemo(() => {
    const openCount = items.filter((i) => i.status === 'open').length;
    return {
      all: items.length,
      open: openCount,
      done: items.length - openCount,
    };
  }, [items]);

  const visible = useMemo(() => {
    if (filter === 'all') return items;
    return items.filter((i) => i.status === filter);
  }, [items, filter]);

  const toggleStatus = async (item: FeedbackItem) => {
    const nextStatus: FeedbackStatus = item.status === 'open' ? 'done' : 'open';
    setBusyId(item.id);
    const ok = await updateFeedbackStatus(item.id, nextStatus);
    setBusyId(null);
    if (!ok) return;
    const nextItems = items.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i));
    setItems(nextItems);
    onOpenCountChange?.(nextItems.filter((i) => i.status === 'open').length);
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    const ok = await deleteFeedbackItem(id);
    setBusyId(null);
    if (!ok) return;
    const nextItems = items.filter((i) => i.id !== id);
    setItems(nextItems);
    onOpenCountChange?.(nextItems.filter((i) => i.status === 'open').length);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="admin-fb-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          data-lenis-prevent
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="admin-fb-card"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-fb-title"
            data-lenis-prevent
            className="w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h2 id="admin-fb-title" className="font-display text-lg font-bold leading-tight">
                  Feedback Inbox
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Admin view · {counts.open} open
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void load()}
                  aria-label="Refresh feedback"
                  className="w-9 h-9 rounded-full grid place-items-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="w-9 h-9 rounded-full grid place-items-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter bar */}
            <div className="px-5 py-3 border-b border-[var(--border)] flex items-center gap-2 shrink-0">
              {(
                [
                  { id: 'open', label: `Open (${counts.open})` },
                  { id: 'done', label: `Done (${counts.done})` },
                  { id: 'all', label: `All (${counts.all})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`h-8 px-3.5 rounded-full text-xs font-semibold transition ${
                    filter === tab.id
                      ? 'bg-[var(--text)] text-[var(--bg)]'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3" data-lenis-prevent>
              {error && (
                <div className="px-3.5 py-2.5 rounded-xl border border-[var(--bad)]/40 bg-[var(--bad-soft)] text-xs text-[var(--bad)]">
                  {error}
                </div>
              )}

              {loading && items.length === 0 ? (
                <p className="py-10 text-center text-sm text-[var(--text-muted)]">Loading...</p>
              ) : visible.length === 0 ? (
                <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                  No {filter === 'all' ? '' : filter} feedback yet.
                </p>
              ) : (
                visible.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                            item.category === 'issue'
                              ? 'bg-[var(--bad-soft)] text-[var(--bad)]'
                              : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          }`}
                        >
                          {item.category === 'issue' ? (
                            <Bug className="w-3 h-3" />
                          ) : (
                            <Lightbulb className="w-3 h-3" />
                          )}
                          <span>{item.category === 'issue' ? 'Issue' : 'Suggestion'}</span>
                        </span>

                        {item.page_view && (
                          <span className="px-2 py-0.5 rounded-full border border-[var(--border)] text-[10px] font-mono-ui uppercase text-[var(--text-muted)]">
                            {item.page_view}
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono-ui uppercase ${
                            item.status === 'done'
                              ? 'bg-[var(--good-soft)] text-[var(--good)]'
                              : 'bg-[var(--support-soft)] text-[var(--support-text)]'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <span className="text-[11px] font-mono-ui text-[var(--text-muted)]">
                        {formatStamp(item.created_at)}
                      </span>
                    </div>

                    <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-wrap break-words">
                      {item.message}
                    </p>

                    <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-[var(--text-secondary)] truncate">
                        {item.user_email ?? 'Guest'}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void toggleStatus(item)}
                          className="h-8 px-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] inline-flex items-center gap-1 hover:border-[var(--accent)] disabled:opacity-50"
                        >
                          {item.status === 'open' ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--good)]" />
                              <span>Mark done</span>
                            </>
                          ) : (
                            <>
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Reopen</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Delete feedback"
                          className="w-8 h-8 rounded-lg border border-[var(--border)] grid place-items-center text-[var(--text-muted)] hover:text-[var(--bad)] hover:bg-[var(--bad-soft)] disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
