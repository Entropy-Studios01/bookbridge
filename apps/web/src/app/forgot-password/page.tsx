'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound, Loader2 } from 'lucide-react';
import { AuthShowcase } from '@/components/auth-showcase';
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
    <AuthShowcase
      badge="Account Recovery"
      headline="Recover access safely without losing your library."
      subline="We will generate a single-use 6-digit verification code linked to your registered BOOKBRIDGE email."
    >
      <div className="bookbridge-card w-full p-7 shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amberwarm-100 text-amberwarm-600">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink-900">Forgot Password</h1>
            <p className="text-xs text-ink-500">
              Request a 6-digit password reset code for your registered email.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error ? <ErrorBanner message={error} /> : null}
          {success ? <SuccessBanner message={success} /> : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-700">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="reader@bookbridge.in"
              className="bookbridge-input"
            />
          </div>

          <button type="submit" disabled={loading} className="bookbridge-btn-primary w-full py-3">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              'Send Reset Code'
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-500">
          Already have a code?{' '}
          <Link href="/reset-password" className="font-semibold text-brand-600 underline">
            Reset password
          </Link>
        </p>
      </div>
    </AuthShowcase>
  );
}
