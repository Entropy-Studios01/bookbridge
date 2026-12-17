'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { ListingForm } from '@/components/listing-form';
import { EmptyState, LoadingSpinner } from '@/components/state-banners';
import type { ListingType } from '@/lib/types';

function SellContent() {
  const { user, isLoading } = useAuth();
  const params = useSearchParams();
  const typeParam = params.get('type');
  const defaultType: ListingType =
    typeParam === 'DONATION' || typeParam === 'EXCHANGE' ? typeParam : 'SALE';

  if (isLoading) {
    return <LoadingSpinner label="Checking session..." />;
  }

  if (!user) {
    return (
      <EmptyState
        title="Sign in to list a book"
        description="Create a free BOOKBRIDGE account or sign in to publish sale, donation, or exchange listings."
        action={
          <div className="flex gap-3">
            <Link href="/login" className="bookbridge-btn-primary">
              Sign In
            </Link>
            <Link href="/register" className="bookbridge-btn-secondary">
              Create Account
            </Link>
          </div>
        }
      />
    );
  }

  return <ListingForm defaultType={defaultType} />;
}

export default function SellPage() {
  return (
    <div className="bookbridge-container max-w-3xl py-10">
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-bold text-ink-900">List a Book</h1>
        <p className="mt-1 text-sm text-ink-500">
          Share clear photos, honest condition notes, and whether you want to sell, donate, or
          exchange.
        </p>
      </div>
      <Suspense fallback={<LoadingSpinner />}>
        <SellContent />
      </Suspense>
    </div>
  );
}
