'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bug, CheckCircle2, Lightbulb, Send, X } from 'lucide-react';
import { submitFeedback, type FeedbackCategory } from '@/lib/feedbackStore';

interface FeedbackDialogProps {
  open: boolean;
  userId: string | null;
  userEmail: string | null;
  pageView: string;
  onClose: () => void;
}

export default function FeedbackDialog({
  open,
  userId,
  userEmail,
  pageView,
  onClose,
}: FeedbackDialogProps) {
  const [category, setCategory] = useState<FeedbackCategory>('suggestion');
  const [message, setMessage] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSent(false);
    setMessage('');
    setGuestEmail('');
    setCategory('suggestion');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (message.trim().length < 3) {
      setError('Please write at least 3 characters.');
      return;
    }
    setBusy(true);
    const res = await submitFeedback({
      userId,
      userEmail: userEmail ?? (guestEmail.trim() || null),
      category,
      message,
      pageView,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? 'Could not send feedback.');
      return;
    }
    setSent(true);
    setMessage('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="feedback-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="feedback-card"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="feedback-dialog-title"
            className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="feedback-dialog-title" className="font-display text-lg font-bold leading-tight">
                  Send feedback
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Share an idea or report a problem.
                </p>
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

            {sent ? (
              <div className="py-6 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 mx-auto text-[var(--good)]" />
                <div className="font-display text-base font-bold">Feedback sent</div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Thanks. We will review your message soon.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2 h-10 px-6 rounded-xl bg-[var(--text)] text-[var(--bg)] text-sm font-semibold"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {/* Category switch */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCategory('suggestion')}
                    className={`h-10 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      category === 'suggestion'
                        ? 'border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Suggestion</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategory('issue')}
                    className={`h-10 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                      category === 'issue'
                        ? 'border-[var(--bad)]/40 bg-[var(--bad-soft)] text-[var(--bad)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <Bug className="w-3.5 h-3.5" />
                    <span>Issue</span>
                  </button>
                </div>

                {/* Message */}
                <div className="space-y-1">
                  <label htmlFor="feedback-msg" className="text-[11px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">
                    Message
                  </label>
                  <textarea
                    id="feedback-msg"
                    rows={4}
                    maxLength={1500}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      category === 'issue'
                        ? 'Tell us what went wrong...'
                        : 'Tell us what feature or exercise to add...'
                    }
                    className="w-full p-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
                  />
                  <div className="text-right text-[10px] font-mono-ui text-[var(--text-muted)]">
                    {message.length}/1500
                  </div>
                </div>

                {/* Optional guest email */}
                {!userEmail && (
                  <div className="space-y-1">
                    <label htmlFor="feedback-email" className="text-[11px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">
                      Email (optional)
                    </label>
                    <input
                      id="feedback-email"
                      type="email"
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                )}

                {error && (
                  <div className="px-3 py-2 rounded-xl border border-[var(--bad)]/40 bg-[var(--bad-soft)] text-xs text-[var(--bad)]">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60 transition"
                >
                  <Send className="w-4 h-4" />
                  <span>{busy ? 'Sending...' : 'Send feedback'}</span>
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
