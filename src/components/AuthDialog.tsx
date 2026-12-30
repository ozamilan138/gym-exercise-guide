'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Cloud, LogOut } from 'lucide-react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

interface AuthDialogProps {
  open: boolean;
  userEmail: string | null;
  reason?: string | null;
  onClose: () => void;
  onSignedOut: () => void;
}

export default function AuthDialog({ open, userEmail, reason, onClose, onSignedOut }: AuthDialogProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (err) throw err;
        onClose();
      } else {
        const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
        if (err) throw err;
        if (data.session) {
          onClose();
        } else {
          setMessage('Account created. Check your email to confirm, then sign in.');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed. Try again.');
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="auth-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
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
                <h2 className="font-display text-lg font-bold tracking-tight">Cloud Sync</h2>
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
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                {reason && (
                  <p className="px-3 py-2 rounded-xl bg-[var(--accent-soft)] border border-[var(--border-glow)] text-xs text-[var(--accent-text)] leading-relaxed">
                    {reason}
                  </p>
                )}
                <div className="grid grid-cols-2 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                      setMessage(null);
                    }}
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
                    onClick={() => {
                      setMode('signup');
                      setError(null);
                      setMessage(null);
                    }}
                    className={`h-8 rounded-lg transition ${
                      mode === 'signup'
                        ? 'bg-[var(--text)] text-[var(--bg)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    Create account
                  </button>
                </div>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  autoComplete="email"
                  className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="w-full h-10 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />

                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}
                {message && <p className="text-xs text-[var(--good)]">{message}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
                >
                  {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in & sync' : 'Create account'}
                </button>
                <p className="text-[11px] text-[var(--text-muted)] text-center">
                  Sign in once to save plans and logs across all your devices.
                </p>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
