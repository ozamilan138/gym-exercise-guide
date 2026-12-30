'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Cloud, LogOut, Mail, ArrowLeft } from 'lucide-react';
import { getSupabase, isSupabaseConfigured } from '@/lib/supabase';

interface AuthDialogProps {
  open: boolean;
  userEmail: string | null;
  reason?: string | null;
  onClose: () => void;
  onSignedOut: () => void;
}

export default function AuthDialog({ open, userEmail, reason, onClose, onSignedOut }: AuthDialogProps) {
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setError(null);
      setMessage(null);
    }
  }, [open]);

  const sendOtp = async (targetEmail: string) => {
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { error: err } = await supabase.auth.signInWithOtp({
        email: targetEmail.trim(),
        options: {
          shouldCreateUser: true,
        },
      });
      if (err) throw err;
      setStep('code');
      setCode('');
      setMessage(`We sent a 6-digit code to ${targetEmail.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send code. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOtp(email);
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;
    const cleanCode = code.replace(/\D/g, '');
    if (cleanCode.length < 6) {
      setError('Enter the 6-digit code from your email.');
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const { error: err } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: cleanCode,
        type: 'email',
      });
      if (err) throw err;
      setStep('email');
      setCode('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code. Try again.');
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
    setStep('email');
    setCode('');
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
                  {userEmail ? 'Account' : 'Sign in with OTP'}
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
            ) : step === 'email' ? (
              <form onSubmit={handleSendSubmit} className="space-y-3">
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
                  {busy ? 'Sending code…' : 'Send 6-digit code'}
                </button>

                <p className="text-[11px] text-[var(--text-muted)] text-center">
                  New or returning — we create your account and sign you in right after verifying.
                </p>
              </form>
            ) : (
              <form onSubmit={handleVerifySubmit} className="space-y-3">
                {message && (
                  <p className="px-3 py-2 rounded-xl bg-[var(--good-soft)] border border-[var(--good)]/30 text-xs text-[var(--good)] leading-relaxed">
                    {message}
                  </p>
                )}

                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  aria-label="6-digit OTP code"
                  className="w-full h-12 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] font-mono-ui text-xl font-bold tracking-[0.45em] text-center text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />

                {error && <p className="text-xs text-[var(--bad)]">{error}</p>}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-10 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60 transition"
                >
                  {busy ? 'Verifying…' : 'Verify & sign in'}
                </button>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setError(null);
                      setMessage(null);
                    }}
                    className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Change email</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => sendOtp(email)}
                    className="text-[var(--accent-text)] hover:underline disabled:opacity-50"
                  >
                    Resend code
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
