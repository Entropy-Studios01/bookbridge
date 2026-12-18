'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Trash2 } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { ListingCard } from '@/components/listing-card';
import { EmptyState, ErrorBanner, LoadingSpinner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { WishlistItem } from '@/lib/types';

export default function WishlistPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    bookbridgeApi
      .getWishlist()
      .then((rows) => {
        if (active) setItems(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load wishlist');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const remove = async (listingId: string) => {
    await bookbridgeApi.removeFromWishlist(listingId).catch(() => undefined);
    setItems((prev) => prev.filter((item) => item.listingId !== listingId));
  };

  return (
    <DashboardShell title="Saved Wishlist" subtitle="Books you bookmarked for later.">
      {error ? <ErrorBanner message={error} /> : null}
      {loading ? (
        <LoadingSpinner />
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <div key={item.id} className="space-y-2">
              <ListingCard listing={item.listing} />
              <button
                type="button"
                onClick={() => void remove(item.listingId)}
                className="bookbridge-btn-secondary w-full py-1.5 text-xs text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Remove from Wishlist
              </button>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          variant="wishlist"
          title="Your wishlist is empty"
          description="Save books from discovery or detail pages to compare editions and prices."
          action={
            <Link href="/browse" className="bookbridge-btn-primary">
              Browse Books
            </Link>
          }
        />
      )}
    </DashboardShell>
  );
}
