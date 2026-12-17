'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Pencil, PlusCircle, Trash2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { CONDITION_LABELS, LISTING_TYPE_STYLES } from '@/components/listing-card';
import { EmptyState, ErrorBanner, LoadingSpinner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { Listing } from '@/lib/types';

export default function MyListingsPage() {
  const { user } = useAuth();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    bookbridgeApi
      .getMyListings()
      .then((rows) => {
        if (active) setListings(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to fetch listings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.deleteListing(id);
      setListings((prev) => prev.filter((item) => item.id !== id));
      setSuccess('Listing removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete listing');
    }
  };

  return (
    <DashboardShell
      title="My Listings"
      subtitle="Manage your sale, donation, and exchange book listings."
    >
      <div className="flex justify-end">
        <Link href="/sell" className="bookbridge-btn-primary">
          <PlusCircle className="h-4 w-4" /> Create New Listing
        </Link>
      </div>

      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      {loading ? (
        <LoadingSpinner />
      ) : listings.length > 0 ? (
        <div className="space-y-3">
          {listings.map((item) => {
            const typeMeta = LISTING_TYPE_STYLES[item.listingType];
            return (
              <div
                key={item.id}
                className="bookbridge-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${typeMeta.badgeClass}`}>
                      {typeMeta.label}
                    </span>
                    <span className="rounded bg-paper-100 px-2 py-0.5 text-xs text-ink-700">
                      {item.status}
                    </span>
                    <span className="text-xs text-ink-500">{CONDITION_LABELS[item.condition]}</span>
                  </div>
                  <Link
                    href={`/books/${item.id}`}
                    className="mt-1.5 block font-serif text-lg font-semibold text-ink-900 hover:text-brand-600"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-ink-500">
                    {item.author} · {item.city}, {item.state} ·{' '}
                    {item.listingType === 'SALE' ? `₹${item.priceInr ?? 0}` : typeMeta.label}
                  </p>
                </div>

                <div className="flex shrink-0 gap-2">
                  <Link
                    href={`/dashboard/listings/${item.id}/edit`}
                    className="bookbridge-btn-secondary py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    className="bookbridge-btn-secondary py-2 text-xs text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="You have not listed any books yet"
          description="List a book to sell, donate free to a student, or propose an exchange."
          action={
            <Link href="/sell" className="bookbridge-btn-primary">
              List Your First Book
            </Link>
          }
        />
      )}
    </DashboardShell>
  );
}
