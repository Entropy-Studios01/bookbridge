'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpenCheck, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { AuthShowcase } from '@/components/auth-showcase';
import { ErrorBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function RegisterPage() {
  const router = useRouter();
  const { applyAuthResponse } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await bookbridgeApi.register({
        name,
        email,
        password,
        preferredLanguage,
        city: city.trim() || undefined,
        state: stateName.trim() || undefined,
      });
      await applyAuthResponse(res);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShowcase
      badge="Join the Reading Circle"
      headline="Share textbooks, discover editions, save together."
      subline="One free BOOKBRIDGE account lets you buy, list, donate, or exchange books with campus readers."
    >
      <div className="bookbridge-card w-full p-7 shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
            <BookOpenCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink-900">Create your BOOKBRIDGE account</h1>
            <p className="text-xs text-ink-500">
              Buy, sell, donate, and exchange books with one unified account.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error ? <ErrorBanner message={error} /> : null}

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">Full Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="bookbridge-input"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
              className="bookbridge-input"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-700">
              Password (min 8 chars, include letters &amp; numbers)
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">City (optional)</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Pune"
                className="bookbridge-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">State (optional)</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Maharashtra"
                className="bookbridge-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">
              Preferred Language
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value)}
              className="bookbridge-input"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="mr">Marathi</option>
              <option value="ta">Tamil</option>
              <option value="te">Telugu</option>
              <option value="bn">Bengali</option>
            </select>
          </div>

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full py-3">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              'Create Free Account'
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShowcase>
  );
}
