import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Compass,
  GraduationCap,
  HeartHandshake,
  Lock,
  MessageSquare,
  Repeat,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { AppLink } from '@/components/app-link';
import {
  HeroBridgeIllustration,
  MissionBridgeIllustration,
} from '@/components/bookbridge-artwork';
import { ExperienceShowcase } from '@/components/experience-showcase';
import { FinalCtaSection } from '@/components/final-cta';
import { ScrollReveal } from '@/components/scroll-reveal';
import { APP_ROUTES, BRAND_COPY, IS_APP_LIVE, SITE_URL } from '@/lib/site-config';

const STEPS = [
  {
    number: '01',
    title: 'Discover Books',
    description:
      'Search by title, author, ISBN, exam, subject, city, or campus—or browse curated categories across academic and general reading.',
    icon: Search,
  },
  {
    number: '02',
    title: 'Find the Right Copy',
    description:
      'Inspect real cover photos, transparent condition grades (Like New to Acceptable), edition details, and pickup or shipping terms.',
    icon: BookOpenCheck,
  },
  {
    number: '03',
    title: 'Connect In-App',
    description:
      'Submit a purchase, free donation, or book-for-book exchange request and coordinate safely in 1:1 in-app chat without exposing your phone number.',
    icon: MessageSquare,
  },
  {
    number: '04',
    title: 'Complete & Review',
    description:
      'Confirm pickup or delivery through the platform workflow—including dual confirmation for donations and swaps—and leave an honest review.',
    icon: ShieldCheck,
  },
];

const VALUE_PILLARS = [
  {
    title: 'Discover Books From Fellow Readers',
    description:
      'Find textbooks, competitive exam prep, and fiction listed directly by students and readers—complete with edition and condition clarity.',
    icon: Compass,
  },
  {
    title: 'List Books You No Longer Need',
    description:
      'Put finished semester books back to work as a paid listing, a free donation for another learner, or a book-for-book swap.',
    icon: BookOpen,
  },
  {
    title: 'Connect Directly With Privacy Built In',
    description:
      'Private home addresses and phone numbers stay hidden from public profiles and listings. Coordinate handoffs via in-app messaging.',
    icon: Lock,
  },
  {
    title: 'Keep Useful Books From Being Forgotten',
    description:
      'Instead of sitting unread on a shelf, editions keep circulating to students and readers who need them right now.',
    icon: Sparkles,
  },
  {
    title: 'Campus Verification & Community Safeguards',
    description:
      'Optional student verification for colleges and universities, plus user blocking and in-app reporting for moderator review.',
    icon: GraduationCap,
  },
];

const LISTING_MODES = [
  {
    title: 'Buy & Sell Used Books',
    description: 'Set clear INR pricing, mark whether negotiable, and specify pickup or shipping.',
    href: APP_ROUTES.browseSale,
    cta: 'Browse books for sale',
    icon: ShoppingBag,
    badgeClass: 'bg-bridge-50 text-bridge-700 border-bridge-200',
  },
  {
    title: 'Donate Books for Free',
    description: 'List textbooks as free donations. Learners send a short request and donors choose.',
    href: APP_ROUTES.browseDonation,
    cta: 'Browse free donations',
    icon: HeartHandshake,
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  {
    title: 'Exchange Book-for-Book',
    description: 'Propose a swap using your own available listings. Locks only when both readers agree.',
    href: APP_ROUTES.browseExchange,
    cta: 'Browse book exchanges',
    icon: Repeat,
    badgeClass: 'bg-amberwarm-50 text-amberwarm-600 border-amberwarm-100',
  },
];

export default function HomePage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND_COPY.name,
    url: SITE_URL,
    description: BRAND_COPY.description,
    ...(IS_APP_LIVE
      ? {
          potentialAction: {
            '@type': 'SearchAction',
            target: `${APP_ROUTES.browse}?q={search_term_string}`,
            'query-input': 'required name=search_term_string',
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* B. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-paper-200 bg-gradient-to-b from-paper-50 via-paper-50 to-bridge-50/45 pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
        <div className="pointer-events-none absolute inset-0 bb-paper-grid opacity-70" />
        <div className="pointer-events-none absolute -right-28 top-6 h-96 w-96 rounded-full bg-bridge-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-8 h-80 w-80 rounded-full bg-amberwarm-100/60 blur-3xl" />

        <div className="bb-container relative grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="bb-fade-up space-y-6 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="bb-eyebrow">
                <Sparkles className="h-3.5 w-3.5 text-amberwarm-500" aria-hidden="true" />
                Where Every Book Finds Its Next Chapter
              </span>
            </div>

            <h1 className="font-serif text-4xl font-bold leading-[1.08] tracking-tight text-ink-900 sm:text-5xl lg:text-[3.5rem]">
              Your Next Favourite Book Is Closer Than You Think.
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-ink-700 sm:text-lg">
              Discover books, connect with fellow readers, and give every book another chapter with
              BookBridge—a community platform to buy, sell, donate, and exchange pre-loved books.
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <AppLink href={APP_ROUTES.browse} className="bb-btn-primary px-6 py-3.5 text-base">
                <span>Explore Books</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </AppLink>
              <AppLink href={APP_ROUTES.register} className="bb-btn-secondary px-6 py-3.5 text-base">
                Join BookBridge
              </AppLink>
            </div>

            {/* Platform Modes Quick Strip */}
            <div className="pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
                Three ways books circulate on BookBridge
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <AppLink
                  href={APP_ROUTES.browseSale}
                  className="inline-flex items-center gap-1.5 rounded-full border border-paper-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-700 shadow-sm transition-colors hover:border-bridge-500/40 hover:text-bridge-700"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-bridge-600" aria-hidden="true" />
                  Buy &amp; Sell Used Books
                </AppLink>
                <AppLink
                  href={APP_ROUTES.browseDonation}
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                >
                  <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                  Free Donations
                </AppLink>
                <AppLink
                  href={APP_ROUTES.browseExchange}
                  className="inline-flex items-center gap-1.5 rounded-full border border-amberwarm-100 bg-amberwarm-50 px-3.5 py-1.5 text-xs font-semibold text-amberwarm-600 transition-colors hover:bg-amberwarm-100"
                >
                  <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                  Book Exchanges
                </AppLink>
              </div>
            </div>
          </div>

          {/* Original Architectural Hero Visual Composition */}
          <div className="bb-fade-up lg:col-span-6" style={{ animationDelay: '90ms' }}>
            <div className="relative mx-auto max-w-xl rounded-3xl border border-paper-200/90 bg-white/90 p-5 shadow-elevated backdrop-blur-sm sm:p-7">
              <div className="flex items-center justify-between border-b border-paper-100 pb-4">
                <div className="flex items-center gap-3">
                  <Image
                    src="/brand/bookbridge-icon.png"
                    alt="BookBridge official app emblem"
                    width={38}
                    height={38}
                    priority
                    className="h-9 w-9 rounded-xl shadow-sm"
                  />
                  <div>
                    <p className="text-xs font-semibold text-ink-900">BookBridge Ecosystem</p>
                    <p className="text-[11px] text-ink-500">Web App &amp; Android Client</p>
                  </div>
                </div>
                <span className="rounded-full bg-bridge-50 px-3 py-1 text-[11px] font-semibold text-bridge-700">
                  Community-driven
                </span>
              </div>

              <div className="mt-4 overflow-hidden rounded-2xl border border-paper-200/70 bg-gradient-to-b from-paper-50 to-bridge-50/50 px-2 pt-3">
                <HeroBridgeIllustration className="mx-auto h-auto w-full max-w-[490px]" />
              </div>

              {/* Grounded Workflow Micro-Cards */}
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-xl border border-paper-200 bg-paper-50/80 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-bridge-700">Condition Clarity</p>
                  <p className="mt-0.5 text-xs text-ink-700">4 honest grades &amp; photos</p>
                </div>
                <div className="rounded-xl border border-paper-200 bg-paper-50/80 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-bridge-700">Private Contact</p>
                  <p className="mt-0.5 text-xs text-ink-700">In-app chat, phone hidden</p>
                </div>
                <div className="rounded-xl border border-paper-200 bg-paper-50/80 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold text-bridge-700">Campus Trust</p>
                  <p className="mt-0.5 text-xs text-ink-700">Student ID / email review</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. HOW BOOKBRIDGE WORKS */}
      <section id="how-it-works" className="bb-container py-16 sm:py-24">
        <ScrollReveal>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl space-y-3">
              <span className="bb-eyebrow">Simple Reader Workflow</span>
              <h2 className="font-serif text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                How BookBridge Works
              </h2>
              <p className="text-base leading-relaxed text-ink-700">
                Every step on BookBridge is structured around clear book details, direct in-app
                communication, and mutual confirmation.
              </p>
            </div>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-bridge-700 transition-colors hover:text-bridge-900"
            >
              <span>Full workflow guide</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="relative mt-12">
          {/* Desktop Connecting Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-10 right-10 top-12 hidden h-0.5 bg-gradient-to-r from-bridge-100 via-bridge-500/35 to-bridge-100 lg:block"
          />

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <ScrollReveal key={step.number} delayMs={index * 70}>
                  <article className="bb-card-hover relative flex h-full flex-col p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-bridge-700 text-white shadow-sm">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-serif text-2xl font-bold text-bridge-600/30">
                        {step.number}
                      </span>
                    </div>
                    <h3 className="mt-5 font-serif text-xl font-bold text-ink-900">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
                      {step.description}
                    </p>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        </div>

        {/* Three Supported Modes Cards */}
        <ScrollReveal delayMs={120}>
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {LISTING_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <AppLink
                  key={mode.title}
                  href={mode.href}
                  className="bb-card-hover group flex flex-col justify-between p-6"
                >
                  <div>
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${mode.badgeClass}`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-serif text-lg font-bold text-ink-900 group-hover:text-bridge-700">
                      {mode.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-700">
                      {mode.description}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-bridge-700">
                    {IS_APP_LIVE ? mode.cta : 'Preview in Experience Showcase'}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </AppLink>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* D. WHY BOOKBRIDGE? */}
      <section className="border-y border-paper-200 bg-white py-16 sm:py-24">
        <div className="bb-container">
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              <span className="bb-eyebrow">Built With Purpose</span>
              <h2 className="mt-4 font-serif text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                Why Readers Choose BookBridge
              </h2>
              <p className="mt-3 text-base leading-relaxed text-ink-700">
                Finding the right edition shouldn&apos;t mean guesswork, noisy chat groups, or
                sharing personal contact details publicly.
              </p>
            </div>
          </ScrollReveal>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-6">
            {VALUE_PILLARS.map((pillar, index) => {
              const Icon = pillar.icon;
              const spanClass = index < 2 ? 'md:col-span-3' : 'md:col-span-2';
              return (
                <ScrollReveal key={pillar.title} delayMs={index * 60} className={spanClass}>
                  <div className="flex h-full flex-col rounded-2xl border border-paper-200 bg-paper-50/75 p-6 transition-all duration-200 hover:border-bridge-500/35 hover:bg-white hover:shadow-card sm:p-7">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-bridge-200 bg-bridge-50 text-bridge-700">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 font-serif text-xl font-bold text-ink-900">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
                      {pillar.description}
                    </p>
                  </div>
                </ScrollReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* E. EXPLORE THE BOOKBRIDGE EXPERIENCE */}
      <section id="experience" className="bb-container scroll-mt-20 py-16 sm:py-24">
        <ScrollReveal>
          <div className="mb-10 max-w-2xl space-y-3">
            <span className="bb-eyebrow">Inside the Platform</span>
            <h2 className="font-serif text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
              Explore the BookBridge Experience
            </h2>
            <p className="text-base leading-relaxed text-ink-700">
              Preview the core workflows implemented across the BookBridge web and mobile
              applications—from ISBN-assisted listings to verified student profiles.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={80}>
          <ExperienceShowcase />
        </ScrollReveal>
      </section>

      {/* F. COMMUNITY / MISSION SECTION */}
      <section className="border-t border-paper-200 bg-paper-100/60 py-16 sm:py-24">
        <div className="bb-container">
          <ScrollReveal>
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-3xl border border-paper-200 bg-white p-4 shadow-card">
                  <MissionBridgeIllustration className="h-auto w-full" />
                </div>
              </div>

              <div className="space-y-5 lg:col-span-7">
                <span className="bb-eyebrow">Our Mission</span>
                <h2 className="font-serif text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
                  A book shouldn&apos;t lose its value after one reader finishes the last page.
                </h2>
                <p className="text-base leading-relaxed text-ink-700">
                  Every semester, useful textbooks, reference volumes, and stories end up boxed
                  away while another student nearby starts searching for the exact same title.
                </p>
                <p className="text-base leading-relaxed text-ink-700">
                  BookBridge exists to bridge that gap—making it straightforward to discover books,
                  connect with the person holding them, and pass knowledge on through sales, free
                  donations, or book-for-book exchanges.
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <Link href="/about" className="bb-btn-secondary">
                    About BookBridge
                  </Link>
                  <Link
                    href="/safety"
                    className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-semibold text-bridge-700 hover:text-bridge-900"
                  >
                    Read Exchange Safety Guide →
                  </Link>
                </div>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* G. FINAL CTA SECTION */}
      <ScrollReveal>
        <FinalCtaSection />
      </ScrollReveal>
    </>
  );
}
