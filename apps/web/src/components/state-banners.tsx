'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Database, Loader2 } from 'lucide-react';
import { bookbridgeApi } from '@/lib/api-client';
import type { HealthReadiness } from '@/lib/types';
import { EmptyScene, type EmptySceneVariant } from './bookbridge-illustrations';

export function LoadingCards({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="bookbridge-card overflow-hidden p-4">
          <div className="h-44 rounded-lg bb-shimmer" />
          <div className="mt-4 h-4 w-3/4 rounded bb-shimmer" />
          <div className="mt-2 h-3 w-1/2 rounded bb-shimmer" />
          <div className="mt-4 flex justify-between">
            <div className="h-5 w-20 rounded bb-shimmer" />
            <div className="h-5 w-16 rounded bb-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-12 text-sm text-ink-700">
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
  variant = 'books',
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  variant?: EmptySceneVariant;
}) {
  return (
    <div className="bookbridge-card bb-fade-up flex flex-col items-center justify-center bg-gradient-to-b from-white to-paper-50/70 px-6 py-12 text-center">
      <EmptyScene variant={variant} className="h-28 w-40" />
      <h3 className="mt-3 font-serif text-xl font-semibold text-ink-900">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-500">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="bb-fade-up flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
      <span>{message}</span>
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="bb-fade-up flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
    >
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
      <span>{message}</span>
    </div>
  );
}

export function DatabaseStatusNotice() {
  const [readiness, setReadiness] = useState<HealthReadiness | null>(null);
  const [apiOffline, setApiOffline] = useState(false);

  useEffect(() => {
    let active = true;
    bookbridgeApi
      .checkReadiness()
      .then((res) => {
        if (active) setReadiness(res);
      })
      .catch(() => {
        if (active) setApiOffline(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!apiOffline && (!readiness || readiness.status === 'ready')) {
    return null;
  }

  return (
    <div className="border-b border-amber-200 bg-amberwarm-100/90 py-2.5 text-xs text-ink-900">
      <div className="bookbridge-container flex items-center gap-2">
        <Database className="h-4 w-4 shrink-0 text-amberwarm-600" />
        {apiOffline ? (
          <span>
            Backend API is currently unreachable at <code>localhost:4000</code>. Start{' '}
            <code>apps/api</code> to enable live data.
          </span>
        ) : (
          <span>
            <strong>PostgreSQL database not connected yet:</strong> API server is live, but
            database-backed reads and writes require PostgreSQL connectivity configured in{' '}
            <code>apps/api/.env</code> ({readiness?.checks.database.reason ?? 'Database unconfigured'}).
          </span>
        )}
      </div>
    </div>
  );
}
