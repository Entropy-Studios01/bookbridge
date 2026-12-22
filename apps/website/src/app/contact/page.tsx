import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { HelpCircle, Info, Mail, ShieldAlert } from 'lucide-react';
import { AppLink } from '@/components/app-link';
import { APP_ROUTES, CONTACT_EMAIL, IS_APP_LIVE } from '@/lib/site-config';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Find support resources, in-app moderation reporting details, and official contact configuration status for BookBridge.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return (
    <section className="bb-container max-w-4xl py-14 sm:py-20">
      <div className="space-y-4">
        <span className="bb-eyebrow">Support &amp; Inquiries</span>
        <h1 className="font-serif text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
          Contact BookBridge
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-ink-700 sm:text-lg">
          Need help with a listing, student verification, or account safety? Use the verified
          platform support pathways below.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="bb-card p-7">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-bridge-50 text-bridge-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-serif text-xl font-bold text-ink-900">
            Report Listings or Users In-App
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">
            If you encounter a misleading book condition, pirated copy, or inappropriate message,
            use the built-in Report action on the listing, conversation, order, or user profile
            inside the BookBridge application for moderator review.
          </p>
          <div className="mt-5">
            <AppLink
              href={IS_APP_LIVE ? APP_ROUTES.browse : '/app-coming-soon'}
              className="text-sm font-semibold text-bridge-700 hover:underline"
            >
              {IS_APP_LIVE ? 'Open BookBridge Web App →' : 'App launch status →'}
            </AppLink>
          </div>
        </div>

        <div className="bb-card p-7">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-bridge-50 text-bridge-700">
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-serif text-xl font-bold text-ink-900">
            Help &amp; Safety Resources
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">
            Review condition grading definitions, exchange confirmation steps, and in-person pickup
            safety guidance before meeting another reader.
          </p>
          <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-bridge-700">
            <Link href="/how-it-works" className="hover:underline">
              How It Works
            </Link>
            <Link href="/safety" className="hover:underline">
              Safety Guide
            </Link>
            {IS_APP_LIVE ? (
              <a href={APP_ROUTES.help} className="hover:underline">
                App Help Center
              </a>
            ) : null}
          </div>
        </div>
      </div>

      {/* Transparent Support Email Configuration Card */}
      <div className="mt-8 rounded-2xl border border-paper-200 bg-white p-7 shadow-card">
        <div className="flex items-start gap-4">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper-100 text-ink-700">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h2 className="font-serif text-xl font-bold text-ink-900">Direct Email Inquiries</h2>
            {CONTACT_EMAIL ? (
              <>
                <p className="text-sm leading-relaxed text-ink-700">
                  For general questions or policy inquiries, reach the configured support inbox:
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="bb-btn-primary mt-2 inline-flex"
                >
                  {CONTACT_EMAIL}
                </a>
              </>
            ) : (
              <div className="rounded-xl border border-amberwarm-100 bg-amberwarm-50 p-4 text-sm text-ink-700">
                <p className="flex items-center gap-2 font-semibold text-ink-900">
                  <Info className="h-4 w-4 text-amberwarm-600" aria-hidden="true" />
                  <span>Support inbox configuration pending</span>
                </p>
                <p className="mt-1.5 leading-relaxed">
                  An official public support email address has not yet been configured in{' '}
                  <code className="rounded bg-white px-1.5 py-0.5 text-xs">
                    NEXT_PUBLIC_CONTACT_EMAIL
                  </code>
                  . No contact form is displayed here to avoid simulating message delivery without a
                  verified support endpoint.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
