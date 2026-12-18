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
      className="bookbridge-card-interactive group relative flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-paper-100 via-paper-50 to-brand-50/60">
        {coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={coverUrl}
            alt={listing.title}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center gap-2 text-ink-500">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-paper-200 bg-white/90 shadow-sm transition-transform duration-300 group-hover:scale-105">
              <BookOpen className="h-7 w-7 text-brand-600/80" />
            </div>
            <span className="max-w-[80%] truncate rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-ink-700">
              {listing.subject}
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/15 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur-xs ${typeMeta.badgeClass}`}
        >
          {typeMeta.label}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-500">
          <span className="truncate font-semibold text-brand-600">{listing.subject}</span>
          <span className="shrink-0 rounded-md border border-paper-200 bg-paper-50 px-2 py-0.5 font-medium text-ink-700">
            {CONDITION_LABELS[listing.condition]}
          </span>
        </div>

        <h3 className="mt-2 line-clamp-2 font-serif text-base font-semibold leading-snug text-ink-900 transition-colors group-hover:text-brand-600">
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
