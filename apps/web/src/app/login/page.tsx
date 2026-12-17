'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { ErrorBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function LoginPage() {
  const router = useRouter();
  const { applyAuthResponse } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="bookbridge-container flex justify-center py-14">
      <div className="bookbridge-card w-full max-w-md p-7">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Sign in to BOOKBRIDGE</h1>
        <p className="mt-1 text-sm text-ink-500">
          Manage your listings, messages, requests, and saved books.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error ? <ErrorBanner message={error} /> : null}

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">Email address</label>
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
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-ink-700">Password</label>
              <Link href="/forgot-password" className="text-xs font-medium text-brand-600 hover:underline">
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="bookbridge-input"
            />
          </div>

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          New to BOOKBRIDGE?{' '}
          <Link href="/register" className="font-semibold text-brand-600 hover:underline">
            Create a free account
          </Link>
        </p>
      </div>
    </div>
  );
}
