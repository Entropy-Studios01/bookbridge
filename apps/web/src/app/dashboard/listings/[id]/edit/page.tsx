'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { DashboardShell } from '@/components/dashboard-shell';
import { ListingForm } from '@/components/listing-form';
import { ErrorBanner, LoadingSpinner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { Listing } from '@/lib/types';

export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    bookbridgeApi
      .getListing(id)
      .then((res) => {
        if (active) setListing(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load listing');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <DashboardShell title="Edit Listing" subtitle="Update book details, status, or photos.">
      <Link
        href="/dashboard/listings"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to My Listings
      </Link>

      {error ? <ErrorBanner message={error} /> : null}
      {loading ? <LoadingSpinner /> : listing ? <ListingForm initialListing={listing} /> : null}
    </DashboardShell>
  );
}
