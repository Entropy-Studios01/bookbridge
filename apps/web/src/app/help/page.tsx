import React from 'react';
import Link from 'next/link';

export default function HelpPage() {
  return (
    <div className="bookbridge-container max-w-3xl space-y-6 py-12">
      <h1 className="font-serif text-3xl font-bold text-ink-900">Help &amp; Support</h1>
      <div className="bookbridge-card space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <h2 className="font-serif text-xl font-semibold text-ink-900">How BOOKBRIDGE Works</h2>
        <p>
          BOOKBRIDGE connects buyers, sellers, donors, and readers looking to exchange books.
          Listings clearly show condition grades (Like New, Very Good, Good, Acceptable), pickup or
          shipping availability, and city/state location.
        </p>
        <h2 className="font-serif text-xl font-semibold text-ink-900">Condition Guidelines</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li><strong>Like New:</strong> Crisp cover and pages, no writing or highlighting.</li>
          <li><strong>Very Good:</strong> Light shelf wear, clean pages, intact spine.</li>
          <li><strong>Good:</strong> Noticeable use, light pencil notes or mild corner wear.</li>
          <li><strong>Acceptable:</strong> Complete readable pages with heavier highlighting or wear.</li>
        </ul>
        <p className="pt-2">
          Need safety advice? Read our{' '}
          <Link href="/policies/safety" className="font-semibold text-brand-600 underline">
            Exchange Safety Guide
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
