'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import { Loader2, AlertCircle, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    if (data.user?.app_metadata?.portfolio_admin !== true) {
      await supabase.auth.signOut({ scope: 'local' });
      setError('This account does not have administrator access.');
      setLoading(false);
      return;
    }
    router.replace('/setting');
  };

  return (
    <main
      id="main-content"
      className="dark min-h-screen bg-[#0e0e0f] text-[#f1eee9] flex flex-col justify-between px-4 py-8 sm:px-6 font-sans selection:bg-[#ff5a3d]/30 selection:text-[#f1eee9]"
    >
      <div className="w-full max-w-[400px] mx-auto">
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 text-xs font-mono uppercase tracking-[0.12em] text-[#a1a1aa] hover:text-[#f1eee9] transition-colors"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to dri4n.com</span>
        </Link>
      </div>

      <section
        aria-labelledby="login-heading"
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
              id="login-heading"
              className="text-2xl font-semibold tracking-tight text-[#f1eee9] pt-1"
            >
              Admin Sign In
            </h1>
            <p className="text-sm text-[#a1a1aa]">
              Sign in to manage portfolio projects, articles, and media.
            </p>
          </header>

          <form onSubmit={handleLogin} className="space-y-5" noValidate={false}>
            <div className="space-y-2">
              <label
                htmlFor="login-email"
                className="block text-xs font-mono uppercase tracking-[0.1em] text-[#d4d4d8]"
              >
                Email
              </label>
              <input
                id="login-email"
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

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-mono uppercase tracking-[0.1em] text-[#d4d4d8]"
                >
                  Password
                </label>
                <Link
                  href="/reset-password"
                  className="text-xs text-[#ff7a5c] hover:text-[#ff9b82] hover:underline underline-offset-4 transition-colors py-1"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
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

            {error && (
              <div
                role="alert"
                className="p-3.5 bg-[#2a1215] border border-[#7f1d1d] rounded-[6px] flex items-start gap-2.5 text-[#fca5a5] text-xs leading-relaxed"
              >
                <AlertCircle size={15} aria-hidden="true" className="shrink-0 mt-0.5" />
                <span>{error}</span>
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
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>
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
