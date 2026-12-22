import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HeartHandshake,
  MessageSquare,
  Repeat,
  Search,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { AppLink } from '@/components/app-link';
import { FinalCtaSection } from '@/components/final-cta';
import { APP_ROUTES } from '@/lib/site-config';

export const metadata: Metadata = {
  title: 'How It Works',
  description:
    'Learn how to discover books, buy and sell used copies, request free donations, propose book-for-book exchanges, and coordinate safely on BookBridge.',
  alternates: { canonical: '/how-it-works' },
};

const WORKFLOW_STEPS = [
  {
    step: 'Step 01',
    title: 'Search, Filter, or List a Book',
    body: 'Browse by title, author, ISBN, exam, subject, language, city, or college. Listing owners can publish books in minutes using ISBN lookup, up to 6 photos, and pickup or shipping preferences.',
    icon: Search,
  },
  {
    step: 'Step 02',
    title: 'Check Honest Condition Grades',
    body: 'Every listing declares one of four clear condition grades—Like New, Very Good, Good, or Acceptable—alongside edition and owner notes.',
    icon: BookOpen,
  },
  {
    step: 'Step 03',
    title: 'Send a Request & Chat In-App',
    body: 'Submit a purchase, donation, or exchange proposal and coordinate pickup or shipping through 1:1 in-app messaging with read receipts. Personal phone numbers and home addresses stay hidden.',
    icon: MessageSquare,
  },
  {
    step: 'Step 04',
    title: 'Confirm Completion & Review',
    body: 'For donations and exchanges, both parties confirm completion through the platform workflow. After completion, buyers and receivers can leave a 1–5 star review.',
    icon: ShieldCheck,
  },
];

const CONDITION_GRADES = [
  {
    label: 'Like New',
    detail: 'Crisp cover and pages, no writing or highlighting.',
  },
  {
    label: 'Very Good',
    detail: 'Light shelf wear, clean pages, intact spine.',
  },
  {
    label: 'Good',
    detail: 'Noticeable use, light pencil notes or mild corner wear.',
  },
  {
    label: 'Acceptable',
    detail: 'Complete readable pages with heavier highlighting or wear.',
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <section className="border-b border-paper-200 bg-gradient-to-b from-paper-50 to-bridge-50/40 py-14 sm:py-20">
        <div className="bb-container max-w-4xl space-y-5">
          <span className="bb-eyebrow">Platform Walkthrough</span>
          <h1 className="font-serif text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
            How BookBridge Works
          </h1>
          <p className="text-base leading-relaxed text-ink-700 sm:text-lg">
            BookBridge brings buying, selling, donating, and exchanging pre-loved books into one
            structured workflow designed around clarity and reader safety.
          </p>
        </div>
      </section>

      <section className="bb-container py-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.step} className="bb-card p-7">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-bridge-700 text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-bridge-700">
                    {item.step}
                  </span>
                </div>
                <h2 className="mt-5 font-serif text-2xl font-bold text-ink-900">{item.title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-700">{item.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-paper-200 bg-white py-16">
        <div className="bb-container space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-serif text-3xl font-bold text-ink-900">
              Three Listing Workflows
            </h2>
            <p className="text-sm text-ink-700 sm:text-base">
              Choose how each book circulates when you list or browse.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-paper-200 bg-paper-50/70 p-6">
              <ShoppingBag className="h-6 w-6 text-bridge-700" aria-hidden="true" />
              <h3 className="mt-4 font-serif text-xl font-bold text-ink-900">
                Buy &amp; Sell Used Books
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                Sellers list a price in INR, mark whether it is negotiable, and choose pickup or
                shipping. Requests move transparently from requested to accepted and completed.
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-6">
              <HeartHandshake className="h-6 w-6 text-emerald-700" aria-hidden="true" />
              <h3 className="mt-4 font-serif text-xl font-bold text-ink-900">
                Free Book Donations
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                Donors share finished textbooks for free. Students submit a short request, and the
                donor picks a recipient. Both confirm once the book is handed over.
              </p>
            </div>

            <div className="rounded-2xl border border-amberwarm-100 bg-amberwarm-50/70 p-6">
              <Repeat className="h-6 w-6 text-amberwarm-600" aria-hidden="true" />
              <h3 className="mt-4 font-serif text-xl font-bold text-ink-900">
                Book-for-Book Exchanges
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                Readers propose a swap using one of their own available listings. When accepted,
                the listing reserves automatically and completes upon dual confirmation.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bb-container py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="bb-card p-7 lg:col-span-7">
            <h2 className="font-serif text-2xl font-bold text-ink-900">
              Book Condition Grading Standard
            </h2>
            <p className="mt-2 text-sm text-ink-700">
              Clear condition descriptions help readers know what to expect before meeting or
              arranging delivery.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CONDITION_GRADES.map((grade) => (
                <div
                  key={grade.label}
                  className="rounded-xl border border-paper-200 bg-paper-50 p-4"
                >
                  <p className="font-semibold text-ink-900">{grade.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-700">{grade.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bb-card flex flex-col justify-between p-7 lg:col-span-5">
            <div className="space-y-4">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-bridge-50 text-bridge-700">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 className="font-serif text-2xl font-bold text-ink-900">
                Campus Verification &amp; Safety
              </h2>
              <ul className="space-y-2.5 text-sm text-ink-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-bridge-600" />
                  <span>Submit institutional email or ID proof for moderator verification.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-bridge-600" />
                  <span>Meet at public places like college campuses, libraries, or metro hubs.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-bridge-600" />
                  <span>Report pirated or misleading listings directly inside the app.</span>
                </li>
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 pt-4">
              <Link href="/safety" className="bb-btn-secondary">
                Exchange Safety Guide
              </Link>
              <AppLink href={APP_ROUTES.sell} className="bb-btn-primary">
                <span>List a Book</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </AppLink>
            </div>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
