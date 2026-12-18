'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { AuthShowcase } from '@/components/auth-showcase';
import { ErrorBanner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
    <AuthShowcase
      badge="Set New Password"
      headline="Secure your account with a fresh password."
      subline="Enter the 6-digit verification code and choose a strong password to sign back in."
    >
      <div className="bookbridge-card w-full p-7 shadow-md">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink-900">Set New Password</h1>
            <p className="text-xs text-ink-500">Verify your 6-digit reset code below.</p>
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
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-700">6-Digit Code</label>
            <input
              type="text"
              required
              minLength={6}
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              className="bookbridge-input tracking-widest"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-700">New Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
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
                <span>Updating...</span>
              </>
            ) : (
              'Reset Password'
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-500">
          <Link href="/login" className="font-semibold text-brand-600 underline">
            Return to Sign In
          </Link>
        </p>
      </div>
    </AuthShowcase>
  );
}
