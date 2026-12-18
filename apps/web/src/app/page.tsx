'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  HeartHandshake,
  Lock,
  Repeat,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { AuthLibraryScene } from '@/components/bookbridge-illustrations';
import { ListingCard } from '@/components/listing-card';
import { EmptyState, ErrorBanner, LoadingCards } from '@/components/state-banners';
import { ApiClientError, bookbridgeApi } from '@/lib/api-client';
import { BOOK_CATEGORIES } from '@/lib/categories';
import type { Listing } from '@/lib/types';

export default function HomePage() {
  const router = useRouter();
  const [heroQuery, setHeroQuery] = useState('');
  const [recentListings, setRecentListings] = useState<Listing[]>([]);
  const [affordableListings, setAffordableListings] = useState<Listing[]>([]);
  const [recommendedListings, setRecommendedListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setApiNotice(null);
      try {
        const [recentRes, affordableRes, recRes] = await Promise.all([
          bookbridgeApi.discoverListings({ sort: 'newest', limit: 6 }),
          bookbridgeApi.discoverListings({ listingType: 'SALE', sort: 'price_asc', limit: 3 }),
          bookbridgeApi.getRecommendedListings(3).catch(() => []),
        ]);
        if (mounted) {
          setRecentListings(recentRes.items);
          setAffordableListings(affordableRes.items);
          setRecommendedListings(recRes);
        }
      } catch (err) {
        if (mounted) {
          if (err instanceof ApiClientError && err.statusCode >= 500) {
            setApiNotice(
              'Live listings will appear automatically once PostgreSQL is connected to the NestJS API.',
            );
          } else if (err instanceof Error) {
            setApiNotice(err.message);
          }
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const onHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = heroQuery.trim();
    router.push(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-paper-200 bg-gradient-to-br from-paper-100 via-paper-50 to-brand-50/60 py-12 sm:py-16">
        <div className="pointer-events-none absolute inset-0 bb-paper-grain opacity-75" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-100/60 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-amberwarm-100/70 blur-3xl" />

        <div className="bookbridge-container relative grid items-center gap-10 lg:grid-cols-12">
          <div className="bb-fade-up lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-600/20 bg-white/90 px-3.5 py-1 text-xs font-semibold text-brand-700 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5 text-amberwarm-500" />
              India&apos;s community book marketplace
            </span>
            <h1 className="mt-4 font-serif text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
              Find your next book. Give your old books a new story.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-700 sm:text-lg">
              Discover affordable second-hand textbooks, request free donated books for your
              studies, or swap titles directly with readers in your city.
            </p>

            <form onSubmit={onHeroSearch} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-500" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search by book title, author, ISBN, exam (JEE, UPSC, B.Tech)..."
                  aria-label="Search books on home page"
                  className="w-full rounded-xl border border-paper-300 bg-white py-3.5 pl-11 pr-4 text-sm text-ink-900 shadow-sm transition-all placeholder:text-ink-500 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-600/15"
                />
              </div>
              <button type="submit" className="bookbridge-btn-primary px-6 py-3.5">
                Search Books
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-medium text-ink-600">
              <span className="mr-1 text-ink-500">Popular searches:</span>
              <Link href="/browse?q=HC+Verma" className="rounded-full border border-paper-300 bg-white/80 px-3 py-1 transition-colors hover:border-brand-600/40 hover:text-brand-600">
                HC Verma
              </Link>
              <Link href="/browse?q=NCERT" className="rounded-full border border-paper-300 bg-white/80 px-3 py-1 transition-colors hover:border-brand-600/40 hover:text-brand-600">
                NCERT
              </Link>
              <Link href="/browse?q=Cormen" className="rounded-full border border-paper-300 bg-white/80 px-3 py-1 transition-colors hover:border-brand-600/40 hover:text-brand-600">
                Algorithms
              </Link>
              <Link href="/browse?listingType=DONATION" className="rounded-full border border-emerald-600/20 bg-emerald-50/90 px-3 py-1 text-emerald-800 transition-colors hover:bg-emerald-100">
                Free Donations
              </Link>
            </div>
          </div>

          <div className="bb-fade-up lg:col-span-5">
            <div className="bookbridge-card space-y-3.5 p-5 shadow-md sm:p-6">
              <div className="overflow-hidden rounded-xl border border-paper-200/80 bg-gradient-to-br from-paper-50 to-brand-50/50 px-3 py-2">
                <AuthLibraryScene className="mx-auto h-36 w-full max-w-[300px]" />
              </div>

              <h2 className="font-serif text-xl font-semibold text-ink-900">
                Three ways to circulate books
              </h2>
              <Link
                href="/browse?listingType=SALE"
                className="flex items-start gap-3.5 rounded-xl border border-paper-200 bg-paper-50 p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-600/40 hover:bg-white hover:shadow-xs"
              >
                <span className="rounded-lg bg-brand-100 p-2.5 text-brand-700">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink-900">Buy &amp; Sell Used Books</h3>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Real photos, honest condition grades, and transparent pickup or shipping terms.
                  </p>
                </div>
              </Link>

              <Link
                href="/browse?listingType=DONATION"
                className="flex items-start gap-3.5 rounded-xl border border-paper-200 bg-paper-50 p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-600/40 hover:bg-white hover:shadow-xs"
              >
                <span className="rounded-lg bg-emerald-100 p-2.5 text-emerald-800">
                  <HeartHandshake className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink-900">Donate a Book</h3>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Pass along books you no longer need directly to students and learners for free.
                  </p>
                </div>
              </Link>

              <Link
                href="/browse?listingType=EXCHANGE"
                className="flex items-start gap-3.5 rounded-xl border border-paper-200 bg-paper-50 p-3.5 transition-all duration-150 hover:-translate-y-0.5 hover:border-amberwarm-500/40 hover:bg-white hover:shadow-xs"
              >
                <span className="rounded-lg bg-amberwarm-100 p-2.5 text-amberwarm-600">
                  <Repeat className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink-900">Exchange Books</h3>
                  <p className="mt-0.5 text-xs text-ink-500">
                    Propose a book-for-book swap—confirmed only when both readers agree.
                  </p>
                </div>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="bookbridge-container py-14">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl">
              Browse by Category
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Jump straight to textbooks, exam prep, or general reading.
            </p>
          </div>
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            All categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BOOK_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/browse?subject=${encodeURIComponent(cat.subjectFilter)}`}
              className="bookbridge-card group p-5 hover:border-brand-600/40 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-semibold text-ink-900 group-hover:text-brand-600">
                  {cat.title}
                </h3>
                <ArrowRight className="h-4 w-4 text-ink-500 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600" />
              </div>
              <p className="mt-1 text-sm text-ink-700">{cat.subtitle}</p>
              <p className="mt-3 text-xs text-ink-500">Examples: {cat.examples}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Recently Listed Books */}
      <section className="bookbridge-container py-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl">
              Recently Listed Books
            </h2>
            <p className="mt-1 text-sm text-ink-500">
              Fresh additions from verified readers, students, and donors.
            </p>
          </div>
          <Link
            href="/browse"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Explore all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6">
          {apiNotice ? <ErrorBanner message={apiNotice} /> : null}

          {loading ? (
            <LoadingCards count={3} />
          ) : recentListings.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recentListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          ) : !apiNotice ? (
            <EmptyState
              title="No listings posted yet"
              description="Be the first reader in your city to list a used book for sale, donation, or exchange."
              action={
                <Link href="/sell" className="bookbridge-btn-primary">
                  List Your First Book
                </Link>
              }
            />
          ) : null}
        </div>
      </section>

      {/* Affordable Second-Hand Books */}
      {affordableListings.length > 0 ? (
        <section className="bookbridge-container py-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink-900">
                Affordable Second-Hand Picks
              </h2>
              <p className="mt-1 text-sm text-ink-500">Budget-friendly study copies available now.</p>
            </div>
            <Link
              href="/browse?listingType=SALE&sort=price_asc"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              See lowest prices <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {affordableListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Recommended Books */}
      {recommendedListings.length > 0 ? (
        <section className="bookbridge-container py-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-ink-900">
                Recommended For Your Reading
              </h2>
              <p className="mt-1 text-sm text-ink-500">
                Matched to your subjects, campus, and recent activity.
              </p>
            </div>
            <Link
              href="/browse"
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Browse more <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recommendedListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Donate & Exchange Highlights */}
      <section className="bookbridge-container py-12">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="bookbridge-card border-emerald-200/80 bg-emerald-50/40 p-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              <HeartHandshake className="h-3.5 w-3.5" /> Donate a Book
            </span>
            <h3 className="mt-3 font-serif text-2xl font-bold text-ink-900">
              Help another student learn for free
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              Finished your semester or entrance exam? List your textbooks as free donations.
              Students send a short request with their pickup preference, and you choose whom to
              donate to.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/sell?type=DONATION" className="bookbridge-btn-primary">
                Donate a Book
              </Link>
              <Link href="/browse?listingType=DONATION" className="bookbridge-btn-secondary">
                Browse Free Books
              </Link>
            </div>
          </div>

          <div className="bookbridge-card border-amber-200/80 bg-amberwarm-100/50 p-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amberwarm-100 px-3 py-1 text-xs font-semibold text-amberwarm-600">
              <Repeat className="h-3.5 w-3.5" /> Exchange Books
            </span>
            <h3 className="mt-3 font-serif text-2xl font-bold text-ink-900">
              Swap finished reads with fellow readers
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              Mention what subjects or titles you&apos;d like in return. Interested readers propose an
              exchange from their own listings, and the swap locks only when both accept.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/sell?type=EXCHANGE" className="bookbridge-btn-primary">
                List for Exchange
              </Link>
              <Link href="/browse?listingType=EXCHANGE" className="bookbridge-btn-secondary">
                View Exchange Books
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How BOOKBRIDGE Works & Trust */}
      <section className="border-t border-paper-200 bg-white py-14">
        <div className="bookbridge-container">
          <div className="max-w-2xl">
            <h2 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl">
              How BOOKBRIDGE Works
            </h2>
            <p className="mt-2 text-sm text-ink-500">
              Built around transparent book condition details, safe in-app messaging, and zero
              hidden fees.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-paper-200 bg-paper-50 p-6">
              <BookOpen className="h-6 w-6 text-brand-600" />
              <h3 className="mt-3 font-semibold text-ink-900">1. Discover or List</h3>
              <p className="mt-1.5 text-sm text-ink-700">
                Search by title, author, ISBN, exam, or city—or list your own book in minutes with
                real cover photos and clear condition grading.
              </p>
            </div>

            <div className="rounded-xl border border-paper-200 bg-paper-50 p-6">
              <Lock className="h-6 w-6 text-brand-600" />
              <h3 className="mt-3 font-semibold text-ink-900">2. Coordinate Safely In-App</h3>
              <p className="mt-1.5 text-sm text-ink-700">
                Send purchase, donation, or exchange requests and chat directly inside BOOKBRIDGE
                without exposing your personal phone number or home address.
              </p>
            </div>

            <div className="rounded-xl border border-paper-200 bg-paper-50 p-6">
              <ShieldCheck className="h-6 w-6 text-brand-600" />
              <h3 className="mt-3 font-semibold text-ink-900">3. Complete &amp; Review</h3>
              <p className="mt-1.5 text-sm text-ink-700">
                Confirm pickup or delivery, leave an honest review after completion, and report any
                pirated or misleading listing for moderator review.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
