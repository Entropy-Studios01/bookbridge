'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ErrorBanner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await bookbridgeApi.resetPassword({ email, code, newPassword });
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bookbridge-container flex justify-center py-14">
      <div className="bookbridge-card w-full max-w-md p-7">
        <h1 className="font-serif text-2xl font-bold text-ink-900">Set New Password</h1>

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
              className="bookbridge-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="bookbridge-input"
            />
          </div>

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full">
            {loading ? 'Updating...' : 'Reset Password'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-500">
          <Link href="/login" className="font-semibold text-brand-600 underline">
            Return to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
