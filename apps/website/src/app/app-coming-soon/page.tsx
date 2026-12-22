import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  HeartHandshake,
  MessageSquare,
  Repeat,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'App Coming Soon',
  description:
    'The BookBridge web and mobile application is preparing for public launch. Preview the workflows and learn how BookBridge works.',
  alternates: { canonical: '/app-coming-soon' },
  robots: {
    index: false,
    follow: true,
  },
};

const ACTION_CONTEXT: Record<string, { badge: string; title: string; subtitle: string }> = {
  login: {
    badge: 'Sign In Unavailable Yet',
    title: 'BookBridge App Is Coming Soon.',
    subtitle:
      'Reader sign-in will open once the public BookBridge application is deployed. We do not simulate login or account sessions on the marketing website.',
  },
  register: {
    badge: 'Registration Opening Soon',
    title: 'BookBridge App Is Coming Soon.',
    subtitle:
      'Account registration will be enabled as soon as the live BookBridge web and mobile platform launches publicly. Explore how the workflow works below in the meantime.',
  },
  sell: {
    badge: 'Book Listings Opening Soon',
    title: 'BookBridge App Is Coming Soon.',
    subtitle:
      'Publishing books for sale, free donation, or exchange will open once the public BookBridge application is live.',
  },
};

const DEFAULT_CONTEXT = {
  badge: 'Public Launch In Preparation',
  title: 'BookBridge App Is Coming Soon.',
  subtitle:
    'The interactive BookBridge marketplace and community app is currently being prepared for public hosting. Preview how every workflow operates right here.',
};

const UPCOMING_CAPABILITIES = [
  {
    title: 'Buy & Sell Used Books',
    description: 'Real cover photos, 4 honest condition grades, and transparent pickup or shipping options.',
    icon: ShoppingBag,
  },
  {
    title: 'Free Book Donations',
    description: 'List unneeded textbooks for free and confirm handoffs through mutual reader confirmation.',
    icon: HeartHandshake,
  },
  {
    title: 'Book-for-Book Exchanges',
    description: 'Propose swaps using your own listings—reserved automatically once both readers agree.',
    icon: Repeat,
  },
  {
    title: 'Privacy-First In-App Chat',
    description: 'Coordinate handoffs directly inside BookBridge without exposing personal phone numbers.',
    icon: MessageSquare,
  },
];

export default async function AppComingSoonPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string }>;
}) {
  const { action } = await searchParams;
  const copy = (action && ACTION_CONTEXT[action]) || DEFAULT_CONTEXT;

  return (
    <section className="relative overflow-hidden py-14 sm:py-20">
      <div className="pointer-events-none absolute inset-0 bb-paper-grid opacity-60" />
      <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-bridge-100/70 blur-3xl" />

      <div className="bb-container relative max-w-4xl space-y-10">
        <div className="bb-card space-y-5 p-7 shadow-elevated sm:p-10">
          <span className="bb-eyebrow">
            <Clock className="h-3.5 w-3.5 text-amberwarm-600" aria-hidden="true" />
            {copy.badge}
          </span>

          <h1 className="font-serif text-3xl font-bold tracking-tight text-ink-900 sm:text-5xl">
            {copy.title}
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-ink-700 sm:text-lg">
            {copy.subtitle}
          </p>

          <div className="rounded-xl border border-paper-200 bg-paper-50 p-4 text-xs leading-relaxed text-ink-700 sm:text-sm">
            <p className="flex items-center gap-2 font-semibold text-ink-900">
              <ShieldCheck className="h-4 w-4 text-bridge-700" aria-hidden="true" />
              <span>Honest Status Notice</span>
            </p>
            <p className="mt-1">
              No fake login forms, dummy accounts, or placeholder listings are shown here. Once the
              BookBridge application goes live publicly, all Sign In, Get Started, and Explore
              Books buttons will connect directly to it.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/#experience" className="bb-btn-primary">
              <span>Preview the Experience</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/how-it-works" className="bb-btn-secondary">
              <BookOpen className="h-4 w-4 text-bridge-700" aria-hidden="true" />
              <span>How BookBridge Works</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-ink-700 hover:text-bridge-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="font-serif text-2xl font-bold text-ink-900">
            What Launches With the BookBridge App
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {UPCOMING_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bb-card p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-bridge-50 text-bridge-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-bold text-ink-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
