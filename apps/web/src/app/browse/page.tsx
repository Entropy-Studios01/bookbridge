'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Filter, Search, X } from 'lucide-react';
import { ListingCard } from '@/components/listing-card';
import { EmptyState, ErrorBanner, LoadingCards } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { BookCondition, CollegeItem, Listing, ListingType } from '@/lib/types';

function BrowseContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [q, setQ] = useState(searchParams.get('q') ?? '');
  const [listingType, setListingType] = useState<ListingType | ''>(
    (searchParams.get('listingType') as ListingType) ?? '',
  );
  const [condition, setCondition] = useState<BookCondition | ''>(
    (searchParams.get('condition') as BookCondition) ?? '',
  );
  const [subject, setSubject] = useState(searchParams.get('subject') ?? '');
  const [language, setLanguage] = useState(searchParams.get('language') ?? '');
  const [city, setCity] = useState(searchParams.get('city') ?? '');
  const [collegeId, setCollegeId] = useState(searchParams.get('collegeId') ?? '');
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') ?? '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') ?? '');
  const [sort, setSort] = useState(searchParams.get('sort') ?? 'newest');
  const [page, setPage] = useState(Number(searchParams.get('page') ?? '1'));

  const [items, setItems] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    bookbridgeApi
      .getColleges()
      .then((res) => {
        if (active) setColleges(res.items);
      })
      .catch(() => {
        // Optional campus filter; fallback cleanly if unreachable.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    bookbridgeApi
      .discoverListings({
        q: q.trim() || undefined,
        listingType: listingType || undefined,
        condition: condition || undefined,
        subject: subject.trim() || undefined,
        language: language.trim() || undefined,
        city: city.trim() || undefined,
        collegeId: collegeId || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        sort,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setTotal(res.total);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load listings');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city, collegeId, condition, language, listingType, maxPrice, minPrice, page, q, sort, subject]);

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (listingType) params.set('listingType', listingType);
    if (condition) params.set('condition', condition);
    if (subject.trim()) params.set('subject', subject.trim());
    if (language.trim()) params.set('language', language.trim());
    if (city.trim()) params.set('city', city.trim());
    if (collegeId) params.set('collegeId', collegeId);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);
    if (sort !== 'newest') params.set('sort', sort);
    router.replace(`/browse${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const resetFilters = () => {
    setQ('');
    setListingType('');
    setCondition('');
    setSubject('');
    setLanguage('');
    setCity('');
    setCollegeId('');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setPage(1);
    router.replace('/browse');
  };

  const totalPages = Math.max(1, Math.ceil(total / 12));

  return (
    <div className="bookbridge-container py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-paper-200 pb-6 md:flex-row md:items-end">
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink-900">Browse &amp; Search Books</h1>
          <p className="mt-1 text-sm text-ink-500">
            Filter by listing type, condition, price, language, subject, and city.
          </p>
        </div>
        <div className="text-sm text-ink-500">
          {!loading && !error ? `${total} listing${total === 1 ? '' : 's'} found` : null}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Filters Sidebar */}
        <aside className="lg:col-span-3">
          <form onSubmit={applyFilters} className="bookbridge-card space-y-4 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink-900">
                <Filter className="h-4 w-4 text-brand-600" /> Filters
              </span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-ink-900"
              >
                <X className="h-3.5 w-3.5" /> Reset
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Keyword / ISBN</label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Title, author, ISBN..."
                  className="bookbridge-input pl-9"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Listing Type</label>
              <select
                value={listingType}
                onChange={(e) => {
                  setListingType(e.target.value as ListingType | '');
                  setPage(1);
                }}
                className="bookbridge-input"
              >
                <option value="">All types</option>
                <option value="SALE">Buy / Sale</option>
                <option value="DONATION">Free Donation</option>
                <option value="EXCHANGE">Book Exchange</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Condition</label>
              <select
                value={condition}
                onChange={(e) => {
                  setCondition(e.target.value as BookCondition | '');
                  setPage(1);
                }}
                className="bookbridge-input"
              >
                <option value="">Any condition</option>
                <option value="LIKE_NEW">Like New</option>
                <option value="VERY_GOOD">Very Good</option>
                <option value="GOOD">Good</option>
                <option value="ACCEPTABLE">Acceptable</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">
                Subject / Category
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Physics, Computer Science"
                className="bookbridge-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Language</label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="e.g. English, Hindi"
                className="bookbridge-input"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune, Delhi, Bengaluru"
                className="bookbridge-input"
              />
            </div>

            {colleges.length > 0 ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">
                  Campus / College
                </label>
                <select
                  value={collegeId}
                  onChange={(e) => {
                    setCollegeId(e.target.value);
                    setPage(1);
                  }}
                  className="bookbridge-input"
                >
                  <option value="">All campuses</option>
                  {colleges.map((college) => (
                    <option key={college.id} value={college.id}>
                      {college.shortName ? `${college.shortName} — ` : ''}
                      {college.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Min ₹</label>
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="bookbridge-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-700">Max ₹</label>
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="bookbridge-input"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-700">Sort By</label>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  setPage(1);
                }}
                className="bookbridge-input"
              >
                <option value="newest">Newest listings</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <button type="submit" className="bookbridge-btn-primary w-full">
              Apply Filters
            </button>
          </form>
        </aside>

        {/* Results Grid */}
        <section className="lg:col-span-9">
          {error ? <ErrorBanner message={error} /> : null}

          {loading ? (
            <LoadingCards count={6} />
          ) : items.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((listing) => (
                  <ListingCard key={listing.id} listing={listing} />
                ))}
              </div>

              {totalPages > 1 ? (
                <div className="mt-8 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="bookbridge-btn-secondary"
                  >
                    Previous
                  </button>
                  <span className="text-sm text-ink-700">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="bookbridge-btn-secondary"
                  >
                    Next
                  </button>
                </div>
              ) : null}
            </>
          ) : !error ? (
            <EmptyState
              variant="search"
              title="No matching books found"
              description="Try clearing some filters or check back once more listings are published."
              action={
                <button type="button" onClick={resetFilters} className="bookbridge-btn-secondary">
                  Clear Filters
                </button>
              }
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<div className="bookbridge-container py-10"><LoadingCards count={6} /></div>}>
      <BrowseContent />
    </Suspense>
  );
}
