import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { APP_ROUTES, BRAND_COPY } from '@/lib/site-config';
import { AppLink } from './app-link';
import { BookBridgeMark } from './bookbridge-artwork';

export function SiteFooter() {
  return (
    <footer className="border-t border-paper-200 bg-paper-100/80">
      <div className="bb-container py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600"
            >
              <BookBridgeMark className="h-8 w-8" />
              <span className="font-serif text-xl font-bold tracking-tight text-ink-900">
                {BRAND_COPY.name}
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-700">
              {BRAND_COPY.description}
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-paper-300/80 bg-white px-3.5 py-1.5 text-xs font-medium text-ink-700 shadow-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-bridge-700" aria-hidden="true" />
              <span>Private phone numbers &amp; home addresses are never shown publicly</span>
            </div>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Website
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-700">
              <li>
                <Link href="/" className="transition-colors hover:text-bridge-700">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/how-it-works" className="transition-colors hover:text-bridge-700">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/about" className="transition-colors hover:text-bridge-700">
                  About BookBridge
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition-colors hover:text-bridge-700">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Platform
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-700">
              <li>
                <AppLink href={APP_ROUTES.browse} className="transition-colors hover:text-bridge-700">
                  Explore Books
                </AppLink>
              </li>
              <li>
                <AppLink
                  href={APP_ROUTES.browseSale}
                  className="transition-colors hover:text-bridge-700"
                >
                  Buy &amp; Sell Used Books
                </AppLink>
              </li>
              <li>
                <AppLink
                  href={APP_ROUTES.browseDonation}
                  className="transition-colors hover:text-bridge-700"
                >
                  Free Donations
                </AppLink>
              </li>
              <li>
                <AppLink
                  href={APP_ROUTES.browseExchange}
                  className="transition-colors hover:text-bridge-700"
                >
                  Book Exchanges
                </AppLink>
              </li>
              <li>
                <AppLink href={APP_ROUTES.login} className="transition-colors hover:text-bridge-700">
                  Login / Register
                </AppLink>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Policies
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-ink-700">
              <li>
                <Link href="/privacy" className="transition-colors hover:text-bridge-700">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition-colors hover:text-bridge-700">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/safety" className="transition-colors hover:text-bridge-700">
                  Safety Guide
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-paper-200 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {BRAND_COPY.name}. {BRAND_COPY.tagline}</p>
          <p>Web &amp; Android platform · Privacy-first book circulation</p>
        </div>
      </div>
    </footer>
  );
}
