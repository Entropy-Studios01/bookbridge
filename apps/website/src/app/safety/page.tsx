import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Exchange Safety Guide',
  description:
    'Practical safety tips for in-person pickups, edition checks, and secure in-app communication on BookBridge.',
  alternates: { canonical: '/safety' },
};

const SAFETY_RULES = [
  'Meet in well-lit public places such as college campuses, libraries, or transit hubs.',
  'Inspect the book’s edition, ISBN, and page condition before confirming completion.',
  'Keep all coordination inside BookBridge in-app chat so moderation records remain intact.',
  'Never share OTPs, bank credentials, or unverified advance transfers.',
];

export default function SafetyGuidePage() {
  return (
    <section className="bb-container max-w-3xl py-14 sm:py-20">
      <div className="space-y-3">
        <span className="bb-eyebrow">Reader Safety</span>
        <h1 className="font-serif text-4xl font-bold tracking-tight text-ink-900">
          In-Person Exchange &amp; Pickup Safety Guide
        </h1>
        <p className="text-base text-ink-700">
          Simple precautions for smooth, trustworthy handoffs with fellow readers.
        </p>
      </div>

      <div className="bb-card mt-8 space-y-5 p-7 sm:p-8">
        <ul className="space-y-4">
          {SAFETY_RULES.map((rule) => (
            <li key={rule} className="flex items-start gap-3 text-sm leading-relaxed text-ink-700">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-bridge-700" aria-hidden="true" />
              <span>{rule}</span>
            </li>
          ))}
        </ul>

        <div className="border-t border-paper-200 pt-5 text-sm">
          <Link href="/how-it-works" className="font-semibold text-bridge-700 hover:underline">
            ← Back to How BookBridge Works
          </Link>
        </div>
      </div>
    </section>
  );
}
