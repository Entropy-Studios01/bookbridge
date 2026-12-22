import React from 'react';
import { ArrowRight } from 'lucide-react';
import { APP_ROUTES } from '@/lib/site-config';
import { AppLink } from './app-link';
import { BridgeWatermark } from './bookbridge-artwork';

export function FinalCtaSection({
  headline = 'Your Next Chapter Starts Here.',
  subtitle = 'Explore how BookBridge connects readers across campuses and cities to list, request, donate, and exchange books safely.',
}: {
  headline?: string;
  subtitle?: string;
}) {
  return (
    <section className="bb-container py-16 sm:py-20">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-bridge-900 via-bridge-800 to-bridge-700 px-6 py-12 text-white shadow-elevated sm:px-12 sm:py-16">
        <BridgeWatermark className="pointer-events-none absolute -bottom-6 right-0 h-56 w-[440px] opacity-80 sm:h-64" />
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-bridge-500/20 blur-3xl" />

        <div className="relative max-w-2xl space-y-5">
          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-100">
            Ready when you are
          </span>
          <h2 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
            {headline}
          </h2>
          <p className="text-base leading-relaxed text-blue-100/90 sm:text-lg">{subtitle}</p>

          <div className="flex flex-wrap gap-3 pt-2">
            <AppLink
              href={APP_ROUTES.browse}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-bridge-900 shadow-sm transition-all duration-150 hover:bg-blue-50 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-bridge-800"
            >
              <span>Explore Books</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </AppLink>
            <AppLink
              href={APP_ROUTES.register}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-all duration-150 hover:bg-white/20 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-bridge-800"
            >
              Create Account
            </AppLink>
          </div>
        </div>
      </div>
    </section>
  );
}
