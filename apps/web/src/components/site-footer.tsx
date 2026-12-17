import React from 'react';
import Link from 'next/link';
import { BookOpen, ShieldCheck } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-paper-200 bg-paper-100/70">
      <div className="bookbridge-container py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2 text-ink-900">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="font-serif text-lg font-bold">BOOKBRIDGE</span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-500">
              A trusted Indian book marketplace, donation, and exchange community built to keep
              quality learning resources affordable and circulating among readers and students.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-paper-200 bg-white px-3 py-1 text-xs font-medium text-ink-700">
              <ShieldCheck className="h-4 w-4 text-brand-600" />
              <span>Private home addresses & phone numbers are never shown publicly</span>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              <li>
                <Link href="/browse?listingType=SALE" className="hover:text-brand-600">
                  Buy Used Books
                </Link>
              </li>
              <li>
                <Link href="/browse?listingType=DONATION" className="hover:text-brand-600">
                  Free Donations
                </Link>
              </li>
              <li>
                <Link href="/browse?listingType=EXCHANGE" className="hover:text-brand-600">
                  Book Exchanges
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-brand-600">
                  Browse Categories
                </Link>
              </li>
              <li>
                <Link href="/sell" className="hover:text-brand-600">
                  List a Book
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Trust & Policies
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              <li>
                <Link href="/help" className="hover:text-brand-600">
                  Help & How It Works
                </Link>
              </li>
              <li>
                <Link href="/policies/safety" className="hover:text-brand-600">
                  Exchange Safety Guide
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="hover:text-brand-600">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/policies/terms" className="hover:text-brand-600">
                  Terms & Community Guidelines
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-paper-200 pt-6 text-xs text-ink-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} BOOKBRIDGE. Built for readers across India.</p>
          <p>Zero fabricated listings · Verified community reporting</p>
        </div>
      </div>
    </footer>
  );
}
