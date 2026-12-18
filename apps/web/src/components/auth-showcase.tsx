import React from 'react';
import { BookOpenCheck, MessageSquareHeart, ShieldCheck } from 'lucide-react';
import { AuthLibraryScene } from './bookbridge-illustrations';

interface AuthShowcaseProps {
  badge?: string;
  headline?: string;
  subline?: string;
  children: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: BookOpenCheck,
    text: 'Buy, exchange, or donate textbooks across your campus',
  },
  {
    icon: ShieldCheck,
    text: 'Verified student profiles keep book handoffs trustworthy',
  },
  {
    icon: MessageSquareHeart,
    text: 'Real-time chat with local readers before you meet',
  },
];

export function AuthShowcase({
  badge = 'Campus Reading Community',
  headline = 'Every textbook deserves another semester.',
  subline = 'Connect directly with students nearby to buy affordably, swap course books, or pass yours forward.',
  children,
}: AuthShowcaseProps) {
  return (
    <section className="relative overflow-hidden py-8 sm:py-12">
      <div className="pointer-events-none absolute inset-0 bb-paper-grain opacity-75" />
      <div className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-brand-100/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-amberwarm-100/70 blur-3xl" />

      <div className="bookbridge-container relative">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
          {/* Desktop / Tablet Editorial Library Illustration Panel */}
          <div className="bb-fade-up order-2 min-w-0 rounded-2xl border border-paper-200/90 bg-gradient-to-br from-paper-100/95 via-white to-brand-50/70 p-6 shadow-sm sm:p-8 lg:order-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-600/15 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              <span className="h-1.5 w-1.5 rounded-full bg-amberwarm-500" />
              {badge}
            </span>

            <h2 className="mt-3 font-serif text-2xl font-bold leading-snug text-ink-900 sm:text-3xl">
              {headline}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">{subline}</p>

            <div className="mt-5 rounded-xl border border-paper-200/80 bg-white/80 p-3">
              <AuthLibraryScene className="mx-auto h-44 w-full max-w-[360px] sm:h-52" />
            </div>

            <ul className="mt-5 space-y-2.5">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.text}
                    className="flex items-center gap-2.5 text-xs font-medium text-ink-700 sm:text-sm"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Interactive Auth Form Column */}
          <div className="bb-fade-up order-1 mx-auto w-full min-w-0 max-w-md lg:order-2">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}
