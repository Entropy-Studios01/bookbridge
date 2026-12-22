import React from 'react';
import type { Metadata } from 'next';
import { Info } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'How BookBridge handles user privacy, account credentials, in-app messaging, and student verification records.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPolicyPage() {
  return (
    <section className="bb-container max-w-3xl py-14 sm:py-20">
      <div className="space-y-3">
        <span className="bb-eyebrow">Trust &amp; Privacy</span>
        <h1 className="font-serif text-4xl font-bold tracking-tight text-ink-900">
          Privacy Policy
        </h1>
        <p className="text-sm text-ink-500">
          Based on the implemented BookBridge application privacy architecture.
        </p>
      </div>

      <div className="bb-card mt-8 space-y-6 p-7 text-sm leading-relaxed text-ink-700 sm:p-8">
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-ink-900">1. Privacy by Design</h2>
          <p>
            BookBridge keeps personal contact details private. Your email address, phone number, and
            saved delivery or pickup addresses are never shown on public book listings or public
            reader profiles.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-ink-900">
            2. In-App Communication
          </h2>
          <p>
            Purchase, donation, and exchange conversations take place inside BookBridge&apos;s
            authenticated 1:1 messaging system so users can coordinate pickup or shipping without
            exposing personal phone numbers.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-serif text-xl font-bold text-ink-900">
            3. Account &amp; Session Security
          </h2>
          <p>
            Account passwords are stored using salted cryptographic hashes (Argon2id), and refresh
            tokens are hashed and rotated with reuse detection. Verification documents uploaded for
            student status checks are stored outside public listing asset paths and restricted to
            the submitting owner and authorized moderators.
          </p>
        </section>

        <div className="rounded-xl border border-amberwarm-100 bg-amberwarm-50 p-4 text-xs leading-relaxed text-ink-700">
          <p className="flex items-center gap-2 font-semibold text-ink-900">
            <Info className="h-4 w-4 text-amberwarm-600" aria-hidden="true" />
            <span>Pre-launch legal notice</span>
          </p>
          <p className="mt-1">
            Before public domain launch, add your registered legal entity name, effective date,
            data retention schedule, and verified grievance/privacy contact details here.
          </p>
        </div>
      </div>
    </section>
  );
}
