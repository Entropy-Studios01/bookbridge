'use client';

import React, { useState } from 'react';
import { ErrorBanner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function VerifyEmailPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await bookbridgeApi.verifyEmail({ email, code });
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bookbridge-container flex justify-center py-14">
      <div className="bookbridge-card w-full max-w-md p-7">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Verify your email</h1>
        <p className="mt-1 text-sm text-ink-500">
          Enter the 6-digit verification code sent to your email address.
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
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">6-Digit Code</label>
            <input
              type="text"
              required
              minLength={6}
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="bookbridge-input"
            />
          </div>
          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full">
            {loading ? 'Verifying...' : 'Verify Email'}
          </button>
        </form>
      </div>
    </div>
  );
}
