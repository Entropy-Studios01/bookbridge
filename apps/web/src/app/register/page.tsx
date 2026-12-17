'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { ErrorBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function RegisterPage() {
  const router = useRouter();
  const { applyAuthResponse } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="bookbridge-container flex justify-center py-12">
      <div className="bookbridge-card w-full max-w-lg p-7">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Create your BOOKBRIDGE account</h1>
        <p className="mt-1 text-sm text-ink-500">
          Buy, sell, donate, and exchange books with one unified account.
        </p>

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
            <label className="mb-1 block text-xs font-medium text-ink-700">
              Password (min 8 chars, include letters &amp; numbers)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bookbridge-input"
            />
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

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full">
            {loading ? 'Creating account...' : 'Create Free Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
