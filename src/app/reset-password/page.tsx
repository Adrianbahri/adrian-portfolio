'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  Eye,
  EyeOff,
} from 'lucide-react';

function ResetPasswordContent() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [mode, setMode] = useState<'request' | 'update'>('request');

  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const exchanged = useRef<string | null>(null);
  const [recoveryUser, setRecoveryUser] = useState<string | null>(null);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session) {
        setRecoveryUser(session.user.id);
        setMode('update');
      }
    });
    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code || exchanged.current === code) return;
    exchanged.current = code;
    window.history.replaceState(null, '', '/reset-password');
    void supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) {
        setError('Request a new reset link in this browser.');
      }
    });
  }, [searchParams, supabase.auth]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    const redirectToUrl = `${window.location.origin}/reset-password?type=recovery`;

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: redirectToUrl,
      }
    );

    if (resetError) {
      setError(resetError.message);
    } else {
      setSuccess(
        'Reset link sent. Check your inbox and open the link to set a new password.'
      );
    }
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must contain at least 6 characters.');
      setLoading(false);
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!recoveryUser || user?.id !== recoveryUser) {
      setError('Your recovery session expired. Request a new link.');
      setMode('request');
      setLoading(false);
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({
      password,
    });

    if (updateError) {
      setError(updateError.message);
    } else {
      setSuccess('Password updated. Redirecting to sign in...');
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    }
    setLoading(false);
  };

  return (
    <main
      id="main-content"
      className="dark min-h-screen bg-[#0e0e0f] text-[#f1eee9] flex flex-col justify-between px-4 py-8 sm:px-6 font-sans selection:bg-[#ff5a3d]/30 selection:text-[#f1eee9]"
    >
      <div className="w-full max-w-[400px] mx-auto">
        <Link
          href="/login"
          className="inline-flex min-h-[44px] items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[#a1a1aa] hover:text-[#f1eee9] transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </div>

      <section
        aria-labelledby="reset-heading"
        className="w-full max-w-[400px] mx-auto my-auto py-8"
      >
        <div className="bg-[#151517] border border-[#27272a] rounded-[8px] p-6 sm:p-8">
          <header className="mb-7 space-y-2 border-b border-[#27272a] pb-6">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-[4px] bg-[#ff5a3d] text-[#0e0e0f] font-mono font-bold text-xs flex items-center justify-center shrink-0"
              >
                D
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#a1a1aa]">
                Dri4n Studio
              </span>
            </div>
            <h1
              id="reset-heading"
              className="text-2xl font-semibold tracking-tight text-[#f1eee9] pt-1"
            >
              {mode === 'request' ? 'Reset Password' : 'Set New Password'}
            </h1>
            <p className="text-sm text-[#a1a1aa]">
              {mode === 'request'
                ? 'Enter your admin email to receive a password recovery link.'
                : 'Choose a new password for your admin account.'}
            </p>
          </header>

          {mode === 'request' ? (
            <form onSubmit={handleRequestReset} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="reset-email"
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-[#d4d4d8]"
                >
                  Email
                </label>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full min-h-[44px] bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] px-3.5 py-2.5 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
                  required
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 bg-[#2a1215] border border-[#7f1d1d] rounded-[6px] flex items-start gap-2.5 text-[#fca5a5] text-xs leading-relaxed"
                >
                  <AlertCircle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="p-3.5 bg-[#0f2419] border border-[#14532d] rounded-[6px] flex items-start gap-2.5 text-[#86efac] text-xs leading-relaxed"
                >
                  <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] bg-[#ff5a3d] text-[#0e0e0f] px-4 py-2.5 rounded-[6px] font-semibold text-sm hover:bg-[#ff7056] active:bg-[#e54d32] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading && (
                  <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                )}
                <span>{loading ? 'Sending...' : 'Send recovery link'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="new-password"
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-[#d4d4d8]"
                >
                  New Password
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    name="new-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full min-h-[44px] bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] pl-3.5 pr-12 py-2.5 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="confirm-password"
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-[#d4d4d8]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="confirm-password"
                    name="confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full min-h-[44px] bg-[#0e0e0f] border border-[#2e2e32] rounded-[6px] pl-3.5 pr-12 py-2.5 text-sm text-[#f1eee9] placeholder:text-[#71717a] focus-visible:border-[#ff5a3d] transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label={
                      showConfirm
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    aria-pressed={showConfirm}
                    className="absolute right-1 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-[4px] text-[#a1a1aa] hover:text-[#f1eee9] hover:bg-[#1c1c1f] transition-colors cursor-pointer"
                  >
                    {showConfirm ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 bg-[#2a1215] border border-[#7f1d1d] rounded-[6px] flex items-start gap-2.5 text-[#fca5a5] text-xs leading-relaxed"
                >
                  <AlertCircle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="p-3.5 bg-[#0f2419] border border-[#14532d] rounded-[6px] flex items-start gap-2.5 text-[#86efac] text-xs leading-relaxed"
                >
                  <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                  <span>{success}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[46px] bg-[#ff5a3d] text-[#0e0e0f] px-4 py-2.5 rounded-[6px] font-semibold text-sm hover:bg-[#ff7056] active:bg-[#e54d32] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading && (
                  <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                )}
                <span>{loading ? 'Updating...' : 'Update password'}</span>
              </button>

              <div className="pt-2 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setSuccess(null);
                    setMode('request');
                  }}
                  className="text-xs text-[#a1a1aa] hover:text-[#f1eee9] hover:underline underline-offset-4 transition-colors cursor-pointer py-1"
                >
                  Request a new recovery link
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <footer className="w-full max-w-[400px] mx-auto text-center">
        <p className="font-mono text-[11px] text-[#71717a]">
          dri4n.com/setting
        </p>
      </footer>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="dark min-h-screen bg-[#0e0e0f] flex items-center justify-center p-6">
          <div className="flex items-center gap-2.5 text-[#a1a1aa] font-mono text-xs uppercase tracking-wider">
            <Loader2 className="animate-spin text-[#ff5a3d]" size={16} aria-hidden="true" />
            <span>Loading recovery page...</span>
          </div>
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
