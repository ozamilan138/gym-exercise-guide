'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Cloud, LogOut, Mail, Lock, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { AuthMode } from '@/hooks/useTracker';

interface AuthDialogProps {
  open: boolean;
  mode: AuthMode;
  userEmail: string | null;
  reason?: string | null;
  onModeChange: (mode: AuthMode) => void;
  onClose: () => void;
  onSignedOut: () => void;
}

export default function AuthDialog({
  open,
  mode,
  userEmail,
  reason,
  onModeChange,
  onClose,
  onSignedOut,
}: AuthDialogProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setMessage(null);
      setPassword('');
      setConfirmPassword('');
    }
  }, [open]);

  const switchMode = (next: AuthMode) => {
    onModeChange(next);
    setError(null);
    setMessage(null);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setMessage(null);

    try {
      const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;

      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        onClose();
      } else if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: redirectTo },
        });
        if (err) throw err;
        if (data.session) {
          onClose();
        } else {
          setMessage(`We sent an email to ${email.trim()}. Open it and click the button to sign in.`);
        }
      } else if (mode === 'forgot') {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
        });
        if (err) throw err;
        setMessage(`We sent a reset link to ${email.trim()}. Check your email.`);
      } else if (mode === 'recovery') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setBusy(false);
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setBusy(false);
          return;
        }
        const { error: err } = await supabase.auth.updateUser({ password });
        if (err) throw err;
        setPassword('');
        setConfirmPassword('');
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
    onSignedOut();
    onClose();
  };

  const title =
    mode === 'recovery'
      ? 'Set new password'
      : mode === 'forgot'
        ? 'Reset password'
        : userEmail
          ? 'Account'
          : mode === 'signup'
            ? 'Create account'
            : 'Sign in';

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
                <h2 className="font-display text-lg font-bold tracking-tight">{title}</h2>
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
            ) : mode === 'recovery' ? (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Choose a new password for your account.
                </p>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="New password (6 or more characters)"
                    autoComplete="new-password"
                    className="w-full h-11 sm:h-10 pl-9 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    className="w-full h-11 sm:h-10 pl-9 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
                >
                  {busy ? 'Updating…' : 'Update password'}
                </button>
              </form>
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
            ) : mode === 'forgot' ? (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Enter your email and we will send you a link to reset your password.
                </p>

                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    autoComplete="email"
                    className="w-full h-11 sm:h-10 pl-9 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}
                {message && (
                  <div className="p-3 rounded-xl bg-[var(--good-soft)] border border-[var(--good)]/30 flex items-start gap-2 text-xs text-[var(--good)] leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
                >
                  {busy ? 'Sending link…' : 'Send reset link'}
                </button>

                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)] pt-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to sign in</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {reason && (
                  <p className="px-3 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-glow)] text-xs text-[var(--accent-text)] leading-relaxed">
                    {reason}
                  </p>
                )}

                <div className="grid grid-cols-2 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className={`h-8 rounded-lg transition ${
                      mode === 'signin'
                        ? 'bg-[var(--text)] text-[var(--bg)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('signup')}
                    className={`h-8 rounded-lg transition ${
                      mode === 'signup'
                        ? 'bg-[var(--text)] text-[var(--bg)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Create account
                  </button>
                </div>

                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    autoComplete="email"
                    className="w-full h-11 sm:h-10 pl-9 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (6 or more characters)"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    className="w-full h-11 sm:h-10 pl-9 pr-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-base sm:text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                {mode === 'signin' && (
                  <div className="flex justify-end -mt-1">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs text-[var(--accent-text)] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}
                {message && (
                  <div className="p-3 rounded-xl bg-[var(--good-soft)] border border-[var(--good)]/30 flex items-start gap-2 text-xs text-[var(--good)] leading-relaxed">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
                >
                  {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
