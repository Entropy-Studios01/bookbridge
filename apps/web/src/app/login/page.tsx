'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { AuthShowcase } from '@/components/auth-showcase';
import { ErrorBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const { applyAuthResponse } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await bookbridgeApi.login({ email, password });
      await applyAuthResponse(res);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShowcase
      badge="Welcome Back to BOOKBRIDGE"
      headline="Pick up your reading circle right where you left off."
      subline="Message local readers, track requests, and manage your shared shelves in one place."
    >
      <div className="bookbridge-card w-full p-7 shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink-900">Sign in to BOOKBRIDGE</h1>
            <p className="text-xs text-ink-500">
              Manage your listings, messages, requests, and saved books.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error ? <ErrorBanner message={error} /> : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-700">Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="bookbridge-input"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-ink-700">Password</label>
              <Link href="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="bookbridge-input pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-ink-500 transition-colors hover:bg-paper-100 hover:text-ink-900"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full py-3">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          New to BOOKBRIDGE?{' '}
          <Link href="/register" className="font-semibold text-brand-600 hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </AuthShowcase>
  );
}
