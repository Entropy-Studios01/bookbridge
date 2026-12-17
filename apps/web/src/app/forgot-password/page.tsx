'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ErrorBanner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await bookbridgeApi.forgotPassword(email);
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bookbridge-container flex justify-center py-14">
      <div className="bookbridge-card w-full max-w-md p-7">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Forgot Password</h1>
        <p className="mt-1 text-sm text-ink-500">
          Request a 6-digit password reset code for your registered email.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error ? <ErrorBanner message={error} /> : null}
          {success ? <SuccessBanner message={success} /> : null}

          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="bookbridge-input"
            />
          </div>

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full">
            {loading ? 'Sending...' : 'Send Reset Code'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-500">
          Already have a code?{' '}
          <Link href="/reset-password" className="font-semibold text-brand-600 underline">
            Reset password
          </Link>
        </p>
      </div>
    </div>
  );
}
