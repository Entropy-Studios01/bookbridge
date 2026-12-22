import React from 'react';
import Link from 'next/link';
import { BookOpen } from 'lucide-react';
import { AppLink } from '@/components/app-link';
import { APP_ROUTES } from '@/lib/site-config';

export default function NotFoundPage() {
  return (
    <section className="bb-container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-bridge-50 text-bridge-700">
        <BookOpen className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-serif text-3xl font-bold text-ink-900 sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-ink-700">
        The page you&apos;re looking for isn&apos;t here. Return to the BookBridge homepage or
        explore available books in the app.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="bb-btn-primary">
          Back to Home
        </Link>
        <AppLink href={APP_ROUTES.browse} className="bb-btn-secondary">
          Explore Books
        </AppLink>
      </div>
    </section>
  );
}
