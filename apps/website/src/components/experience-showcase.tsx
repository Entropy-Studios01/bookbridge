'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Heart,
  Lock,
  MapPin,
  MessageSquare,
  Repeat,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import { APP_ROUTES, IS_APP_LIVE } from '@/lib/site-config';
import { AppLink } from './app-link';

type ExperienceTabId = 'discovery' | 'details' | 'messaging' | 'verification';

interface ExperienceTab {
  id: ExperienceTabId;
  label: string;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: ExperienceTab[] = [
  {
    id: 'discovery',
    label: 'Discovery & Search',
    eyebrow: 'Search & Browse',
    title: 'Find exact editions by title, ISBN, subject, or exam.',
    description:
      'Filter listings across sales, free donations, and book-for-book exchanges by condition grade, language, city, or verified campus.',
    highlights: [
      'Filter by Sale, Free Donation, or Exchange',
      'Condition grades: Like New, Very Good, Good, Acceptable',
      'Browse across 6 core study and reading categories',
    ],
    icon: Search,
  },
  {
    id: 'details',
    label: 'Listings & Requests',
    eyebrow: 'Book Details & Creation',
    title: 'Publish in minutes with ISBN lookup and honest condition notes.',
    description:
      'Add up to 6 real photos, grade the copy transparently, and receive structured purchase, donation, or swap proposals.',
    highlights: [
      'ISBN lookup with smart metadata fill',
      'Pickup and/or shipping fulfilment preferences',
      'Dual confirmation for donations and book swaps',
    ],
    icon: BookOpen,
  },
  {
    id: 'messaging',
    label: 'In-App Chat & Wishlist',
    eyebrow: 'Messaging & Saved Books',
    title: 'Coordinate handoffs directly without sharing phone numbers.',
    description:
      'Every listing opens a focused 1:1 conversation with read receipts and block/report safeguards built right into the workflow.',
    highlights: [
      'Real-time listing-scoped chat with read receipts',
      'Save books to your personal Wishlist for later',
      'Block users or report misleading listings anytime',
    ],
    icon: MessageSquare,
  },
  {
    id: 'verification',
    label: 'Profiles & Verification',
    eyebrow: 'Campus Trust & Reviews',
    title: 'Build confidence with verified campus association and reviews.',
    description:
      'Students can submit college email or enrollment verification for moderator review, while completed handoffs unlock honest 1–5 star feedback.',
    highlights: [
      'College & university verification workflow',
      'Public profiles with email verification badge',
      'Post-completion reviews on completed orders',
    ],
    icon: GraduationCap,
  },
];

export function ExperienceShowcase() {
  const [activeTab, setActiveTab] = useState<ExperienceTabId>('discovery');
  const current = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  return (
    <div className="space-y-8">
      {/* Interactive Tab Selector */}
      <div
        role="tablist"
        aria-label="BookBridge implemented features"
        className="flex flex-wrap gap-2 rounded-2xl border border-paper-200 bg-paper-100/80 p-1.5"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600 sm:text-sm ${
                isActive
                  ? 'bg-white text-bridge-700 shadow-sm'
                  : 'text-ink-700 hover:bg-white/60 hover:text-ink-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feature Content + UI Mockup Preview */}
      <div
        role="tabpanel"
        id={`panel-${current.id}`}
        aria-labelledby={`tab-${current.id}`}
        className="bb-card grid grid-cols-1 items-center gap-8 overflow-hidden p-6 sm:p-8 lg:grid-cols-12 lg:p-10"
      >
        <div className="space-y-5 lg:col-span-5">
          <span className="bb-eyebrow">{current.eyebrow}</span>
          <h3 className="font-serif text-2xl font-bold leading-snug text-ink-900 sm:text-3xl">
            {current.title}
          </h3>
          <p className="text-sm leading-relaxed text-ink-700 sm:text-base">
            {current.description}
          </p>

          <ul className="space-y-2.5 pt-1">
            {current.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-ink-700">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-bridge-600"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="pt-2">
            <AppLink
              href={IS_APP_LIVE ? APP_ROUTES.browse : '/how-it-works'}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-bridge-700 transition-colors hover:text-bridge-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600"
            >
              {IS_APP_LIVE
                ? 'Open in BookBridge Web App →'
                : 'Read the full BookBridge workflow →'}
            </AppLink>
          </div>
        </div>

        {/* High-craft Architectural UI Mockup */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-paper-200 bg-paper-50 shadow-card">
            {/* Mock Browser / App Chrome */}
            <div className="flex items-center justify-between border-b border-paper-200 bg-white px-4 py-2.5">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-paper-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-paper-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-paper-300" />
              </div>
              <span className="rounded-md bg-paper-100 px-2.5 py-0.5 text-[11px] font-medium text-ink-500">
                Interface preview · BookBridge Web
              </span>
              <span className="h-2 w-10 rounded-full bg-bridge-100" aria-hidden="true" />
            </div>

            <div className="p-4 sm:p-5">
              {activeTab === 'discovery' ? (
                <div className="space-y-4">
                  {/* Search + Filter strip */}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex flex-1 items-center gap-2 rounded-xl border border-paper-200 bg-white px-3 py-2 text-xs text-ink-500">
                      <Search className="h-3.5 w-3.5 text-bridge-600" />
                      <span>Search title, author, ISBN, exam...</span>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-xl border border-paper-200 bg-white px-3 py-2 text-xs font-medium text-ink-700">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-bridge-600" />
                      <span>Condition &amp; City</span>
                    </div>
                  </div>

                  {/* Mode Pills */}
                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                    <span className="rounded-full bg-bridge-700 px-3 py-1 text-white">
                      All Listings
                    </span>
                    <span className="rounded-full border border-paper-200 bg-white px-3 py-1 text-ink-700">
                      For Sale
                    </span>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
                      Free Donation
                    </span>
                    <span className="rounded-full border border-amberwarm-100 bg-amberwarm-50 px-3 py-1 text-amberwarm-600">
                      Book Exchange
                    </span>
                  </div>

                  {/* Sample Book Listing Preview Cards */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-paper-200 bg-white p-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-bridge-100 px-2 py-0.5 font-semibold text-bridge-700">
                          For Sale
                        </span>
                        <span className="rounded border border-paper-200 bg-paper-50 px-2 py-0.5 font-medium text-ink-700">
                          Very Good
                        </span>
                      </div>
                      <p className="mt-2.5 font-serif text-sm font-semibold text-ink-900">
                        Introduction to Algorithms
                      </p>
                      <p className="text-xs text-ink-500">Computer Science · Edition noted</p>
                      <div className="mt-3 flex items-center justify-between border-t border-paper-100 pt-2.5 text-xs">
                        <span className="font-bold text-ink-900">INR Price · Negotiable</span>
                        <span className="inline-flex items-center gap-1 text-ink-500">
                          <MapPin className="h-3 w-3" /> City / Pickup
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-paper-200 bg-white p-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                          Free Donation
                        </span>
                        <span className="rounded border border-paper-200 bg-paper-50 px-2 py-0.5 font-medium text-ink-700">
                          Like New
                        </span>
                      </div>
                      <p className="mt-2.5 font-serif text-sm font-semibold text-ink-900">
                        Concepts of Physics (Vol. 1 &amp; 2)
                      </p>
                      <p className="text-xs text-ink-500">Competitive Exams · Verified donor</p>
                      <div className="mt-3 flex items-center justify-between border-t border-paper-100 pt-2.5 text-xs">
                        <span className="font-semibold text-emerald-700">Free for Readers</span>
                        <span className="inline-flex items-center gap-1 text-bridge-700">
                          <ShieldCheck className="h-3.5 w-3.5" /> Verified
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : activeTab === 'details' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="flex flex-col justify-between rounded-xl border border-paper-200 bg-white p-4 sm:col-span-5">
                    <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-dashed border-bridge-500/30 bg-bridge-50/60">
                      <div className="text-center">
                        <BookOpen className="mx-auto h-8 w-8 text-bridge-700" />
                        <span className="mt-1.5 block text-[11px] font-semibold text-bridge-700">
                          Up to 6 cover photos
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-ink-500">
                      <span>ISBN-10 / ISBN-13 check</span>
                      <span className="rounded bg-bridge-50 px-2 py-0.5 font-semibold text-bridge-700">
                        Auto-fill
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-paper-200 bg-white p-4 sm:col-span-7">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="rounded-full bg-amberwarm-100 px-2.5 py-0.5 text-amberwarm-600">
                        Book Exchange
                      </span>
                      <span className="rounded-md border border-paper-200 bg-paper-50 px-2 py-0.5 text-ink-700">
                        Condition: Good
                      </span>
                    </div>
                    <div>
                      <p className="font-serif text-base font-bold text-ink-900">
                        Operating System Concepts
                      </p>
                      <p className="mt-0.5 text-xs text-ink-500">
                        Clean pages, light pencil notes · Pickup or Shipping
                      </p>
                    </div>
                    <div className="rounded-lg border border-paper-200 bg-paper-50 p-2.5 text-xs text-ink-700">
                      <div className="flex items-center gap-1.5 font-semibold text-ink-900">
                        <Repeat className="h-3.5 w-3.5 text-amberwarm-600" />
                        <span>Propose Swap From Your Listings</span>
                      </div>
                      <p className="mt-1 text-[11px] text-ink-500">
                        Listing reserves automatically on acceptance and completes when both
                        readers confirm.
                      </p>
                    </div>
                  </div>
                </div>
              ) : activeTab === 'messaging' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="space-y-2.5 rounded-xl border border-paper-200 bg-white p-4 sm:col-span-7">
                    <div className="flex items-center justify-between border-b border-paper-100 pb-2 text-xs">
                      <span className="font-semibold text-ink-900">Listing Conversation</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-bridge-50 px-2 py-0.5 text-[11px] font-medium text-bridge-700">
                        <Lock className="h-3 w-3" /> Phone Hidden
                      </span>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="max-w-[85%] rounded-xl rounded-tl-sm bg-paper-100 px-3 py-2 text-ink-800">
                        Hi! Is the 9th edition still available for campus library pickup?
                      </div>
                      <div className="ml-auto max-w-[85%] rounded-xl rounded-tr-sm bg-bridge-700 px-3 py-2 text-white">
                        Yes, it is available. We can meet at the main campus gate tomorrow.
                      </div>
                      <p className="text-right text-[10px] text-ink-500">Read receipt active</p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-xl border border-paper-200 bg-white p-4 sm:col-span-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-semibold text-ink-900">
                        <Heart className="h-4 w-4 text-amberwarm-600" />
                        <span>Saved to Wishlist</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-ink-600">
                        Bookmark books you need for upcoming semesters and revisit recently viewed
                        titles in your dashboard.
                      </p>
                    </div>
                    <div className="mt-3 rounded-lg border border-paper-200 bg-paper-50 p-2.5 text-[11px] text-ink-600">
                      In-app moderation: report suspicious messages or block users anytime.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="space-y-3 rounded-xl border border-paper-200 bg-white p-4 sm:col-span-6">
                    <div className="flex items-center gap-2 text-xs font-semibold text-ink-900">
                      <GraduationCap className="h-4 w-4 text-bridge-700" />
                      <span>Student Verification</span>
                    </div>
                    <div className="space-y-2 text-[11px] text-ink-700">
                      <div className="rounded-lg border border-paper-200 bg-paper-50 px-3 py-2">
                        College / University selector
                      </div>
                      <div className="rounded-lg border border-paper-200 bg-paper-50 px-3 py-2">
                        Institutional email (.edu / .ac.in) or ID proof
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-bridge-50 px-2.5 py-1 text-[11px] font-semibold text-bridge-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> Moderator-reviewed &amp; access-controlled
                    </span>
                  </div>

                  <div className="space-y-3 rounded-xl border border-paper-200 bg-white p-4 sm:col-span-6">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink-900">Public Reader Profile</span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amberwarm-600">
                        <Star className="h-3.5 w-3.5 fill-amberwarm-500 text-amberwarm-500" />
                        Order Reviews
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-ink-600">
                      Shows display name, city/state, email verification badge, member-since date,
                      and verified post-completion reviews—while keeping private addresses hidden.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
