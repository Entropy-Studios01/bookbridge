import React from 'react';
import type { Metadata } from 'next';
import { Info } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms of Service',
  description:
    'Community guidelines and platform rules for listing, buying, donating, and exchanging books on BookBridge.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <section className="bb-container max-w-3xl py-14 sm:py-20">
      <div className="space-y-3">
        <span className="bb-eyebrow">Community Guidelines</span>
        <h1 className="font-serif text-4xl font-bold tracking-tight text-ink-900">
          Terms of Service &amp; Guidelines
        </h1>
        <p className="text-sm text-ink-500">
          Core rules enforced across the BookBridge marketplace and exchange workflows.
        </p>
      </div>

      <div className="bb-card mt-8 space-y-6 p-7 text-sm leading-relaxed text-ink-700 sm:p-8">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong>Genuine Books Only:</strong> Only list authentic books you physically possess
            and describe their edition, ISBN, and condition honestly.
          </li>
          <li>
            <strong>No Pirated Material:</strong> Pirated, photocopied, or prohibited material is
            strictly disallowed and subject to removal by moderators.
          </li>
          <li>
            <strong>Free Donations Remain Free:</strong> Listings posted as donations must remain
            free of charge and must never be converted into paid offers.
          </li>
          <li>
            <strong>Respectful Conduct &amp; Reporting:</strong> Users may block accounts or submit
            abuse/dispute reports on listings, messages, users, or orders for moderator review.
          </li>
        </ul>

        <div className="rounded-xl border border-amberwarm-100 bg-amberwarm-50 p-4 text-xs leading-relaxed text-ink-700">
          <p className="flex items-center gap-2 font-semibold text-ink-900">
            <Info className="h-4 w-4 text-amberwarm-600" aria-hidden="true" />
            <span>Pre-launch legal notice</span>
          </p>
          <p className="mt-1">
            Before public commercial operation, complete full legal terms including governing
            jurisdiction, dispute resolution clauses, and operator registration details.
          </p>
        </div>
      </div>
    </section>
  );
}
