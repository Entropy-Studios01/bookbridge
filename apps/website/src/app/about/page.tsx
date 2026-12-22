import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { BookOpen, Globe, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { MissionBridgeIllustration } from '@/components/bookbridge-artwork';
import { FinalCtaSection } from '@/components/final-cta';

export const metadata: Metadata = {
  title: 'About BookBridge',
  description:
    'Discover the mission and principles behind BookBridge—connecting students and readers to buy, sell, donate, and exchange pre-loved books.',
  alternates: { canonical: '/about' },
};

const PRINCIPLES = [
  {
    title: 'Give Pre-Loved Books Another Life',
    description:
      'Textbooks, exam guides, and novels stay useful long after one semester ends. BookBridge gives owners an easy way to pass them forward.',
    icon: BookOpen,
  },
  {
    title: 'Privacy by Design',
    description:
      'Personal email addresses, phone numbers, and saved delivery addresses are never exposed on public listings or public profiles.',
    icon: Lock,
  },
  {
    title: 'Honest Listings & Zero Piracy',
    description:
      'Only genuine books are permitted. Condition grades, edition notes, and community reporting keep the catalog trustworthy.',
    icon: ShieldCheck,
  },
  {
    title: 'Accessible Across Web & Mobile',
    description:
      'Built as a unified platform with a modern Next.js web application and a dedicated Flutter Android app backed by a shared API.',
    icon: Smartphone,
  },
];

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-paper-200 bg-gradient-to-b from-paper-50 to-bridge-50/40 py-14 sm:py-20">
        <div className="bb-container grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="bb-eyebrow">About BookBridge</span>
            <h1 className="font-serif text-4xl font-bold tracking-tight text-ink-900 sm:text-5xl">
              Building a connected reading ecosystem—one book at a time.
            </h1>
            <p className="text-base leading-relaxed text-ink-700 sm:text-lg">
              BookBridge is designed to connect students and everyday readers who want an easier,
              more trustworthy way to discover books, sell or donate editions they have finished,
              and swap titles with others.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-3xl border border-paper-200 bg-white p-4 shadow-card">
              <MissionBridgeIllustration className="h-auto w-full" />
            </div>
          </div>
        </div>
      </section>

      <section className="bb-container py-16">
        <div className="max-w-2xl space-y-3">
          <h2 className="font-serif text-3xl font-bold text-ink-900">
            What Guides the Platform
          </h2>
          <p className="text-base text-ink-700">
            Every workflow in BookBridge prioritizes transparent communication and respect for both
            readers and books.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="bb-card p-7">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-bridge-50 text-bridge-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-serif text-xl font-bold text-ink-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">{item.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-t border-paper-200 bg-white py-16">
        <div className="bb-container flex flex-col justify-between gap-6 rounded-3xl border border-paper-200 bg-paper-50 p-8 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-bridge-700">
              <Globe className="h-4 w-4" aria-hidden="true" />
              <span>Platform Policies</span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-ink-900">
              Explore our community guidelines and safety commitments
            </h2>
            <p className="text-sm text-ink-700">
              Review how privacy, safe public handoffs, and reporting work across BookBridge.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/how-it-works" className="bb-btn-secondary">
              How It Works
            </Link>
            <Link href="/privacy" className="bb-btn-secondary">
              Privacy Policy
            </Link>
          </div>
        </div>
      </section>

      <FinalCtaSection />
    </>
  );
}
