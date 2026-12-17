import React from 'react';
import Link from 'next/link';
import { BookOpen, MapPin, ShieldCheck } from 'lucide-react';
import { resolveMediaUrl } from '@/lib/api-client';
import type { BookCondition, Listing, ListingType } from '@/lib/types';

export const CONDITION_LABELS: Record<BookCondition, string> = {
  LIKE_NEW: 'Like New',
  VERY_GOOD: 'Very Good',
  GOOD: 'Good',
  ACCEPTABLE: 'Acceptable',
};

export const LISTING_TYPE_STYLES: Record<
  ListingType,
  { label: string; badgeClass: string }
> = {
  SALE: {
    label: 'For Sale',
    badgeClass: 'bg-brand-100 text-brand-700',
  },
  DONATION: {
    label: 'Free Donation',
    badgeClass: 'bg-emerald-100 text-emerald-800',
  },
  EXCHANGE: {
    label: 'Book Exchange',
    badgeClass: 'bg-amberwarm-100 text-amberwarm-600',
  },
};

export function ListingCard({ listing }: { listing: Listing }) {
  const typeMeta = LISTING_TYPE_STYLES[listing.listingType];
  const coverUrl = resolveMediaUrl(listing.images[0]?.imageUrl);

  return (
    <Link
      href={`/books/${listing.id}`}
      className="bookbridge-card group flex flex-col overflow-hidden hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-paper-100">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-500">
            <BookOpen className="h-9 w-9 text-brand-600/60" />
            <span className="text-xs font-medium">{listing.subject}</span>
          </div>
        )}
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold ${typeMeta.badgeClass}`}
        >
          {typeMeta.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-500">
          <span className="truncate font-medium text-brand-600">{listing.subject}</span>
          <span className="shrink-0 rounded bg-paper-100 px-2 py-0.5 text-ink-700">
            {CONDITION_LABELS[listing.condition]}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 font-serif text-base font-semibold leading-snug text-ink-900 group-hover:text-brand-600">
          {listing.title}
        </h3>
        <p className="mt-1 truncate text-xs text-ink-500">by {listing.author}</p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between border-t border-paper-100 pt-3">
            {listing.listingType === 'SALE' ? (
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-ink-900">
                  ₹{listing.priceInr ?? 0}
                </span>
                {listing.negotiable ? (
                  <span className="text-[11px] font-medium text-ink-500">Negotiable</span>
                ) : null}
              </div>
            ) : listing.listingType === 'DONATION' ? (
              <span className="text-sm font-bold text-emerald-700">Free for Readers</span>
            ) : (
              <span className="text-sm font-semibold text-amberwarm-600">Swap Listing</span>
            )}

            <span className="inline-flex items-center gap-1 text-xs text-ink-500">
              <MapPin className="h-3.5 w-3.5" />
              {listing.city}
            </span>
          </div>

          <div className="mt-2 flex items-center justify-between text-[11px] text-ink-500">
            <span className="truncate">{listing.owner.name}</span>
            {listing.owner.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-brand-600">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </Link>
  );
}
