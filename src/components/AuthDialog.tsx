'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Cloud, LogOut, Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

interface AuthDialogProps {
  open: boolean;
  userEmail: string | null;
  reason?: string | null;
  onClose: () => void;
  onSignedOut: () => void;
}

export default function AuthDialog({ open, userEmail, reason, onClose, onSignedOut }: AuthDialogProps) {
  const [sent, setSent] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setSent(false);
    }
  }, [open]);

  const sendLink = async (targetEmail: string) => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    try {
      const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
      const { error: err } = await supabase.auth.signInWithOtp({
        email: targetEmail.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: redirectTo,
        },
      });
      if (err) throw err;
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send link. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendLink(email);
  };

  const handleSignOut = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
    setSent(false);
    onSignedOut();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="auth-backdrop"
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
            key="auth-card"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            role="dialog"
            aria-modal="true"
            className="w-full max-w-sm rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-[var(--accent)]" />
                <h2 className="font-display text-lg font-bold tracking-tight">
                  {userEmail ? 'Account' : 'Sign in'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full grid place-items-center border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isSupabaseConfigured ? (
              <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                <p>Cloud sign-in is not configured yet.</p>
                <p>
                  Add{' '}
                  <code className="font-mono-ui text-xs text-[var(--text)]">NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                  <code className="font-mono-ui text-xs text-[var(--text)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{' '}
                  to enable sign-in and saving.
                </p>
              </div>
            ) : userEmail ? (
              <div className="space-y-4">
                <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm">
                  <div className="text-[11px] font-mono-ui uppercase tracking-wider text-[var(--text-muted)] mb-0.5">
                    Signed in as
                  </div>
                  <div className="font-medium text-[var(--text)] truncate">{userEmail}</div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="w-full h-10 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--text)] flex items-center justify-center gap-2 hover:border-[var(--accent)] transition"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            ) : sent ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[var(--good-soft)] border border-[var(--good)]/30 flex items-start gap-2.5 text-xs text-[var(--good)] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold mb-0.5">Check your email</p>
                    <p>
                      We sent a sign-in link to <strong className="break-all">{email.trim()}</strong>. Click{' '}
                      <strong>Sign in</strong> in the email to finish automatically.
                    </p>
                  </div>
                </div>

                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}

                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSent(false);
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change email</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => sendLink(email)}
                    className="text-[var(--accent-text)] hover:underline disabled:opacity-50"
                  >
                    {busy ? 'Sending…' : 'Resend link'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {reason && (
                  <p className="px-3 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-glow)] text-xs text-[var(--accent-text)] leading-relaxed">
                    {reason}
                  </p>
                )}

                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    autoComplete="email"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
                >
                  {busy ? 'Sending link…' : 'Send sign-in link'}
                </button>

                <p className="text-[11px] text-[var(--text-muted)] text-center">
                  No password needed. Works for both sign-in and new accounts.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
