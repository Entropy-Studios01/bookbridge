import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { BOOK_CATEGORIES } from '@/lib/categories';

export default function CategoriesPage() {
  return (
    <div className="bookbridge-container py-12">
      <div className="max-w-2xl">
        <h1 className="font-serif text-3xl font-bold text-ink-900">Book Categories</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-500">
          Explore academic textbooks, competitive exam preparation material, regional literature,
          and general reading across India.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {BOOK_CATEGORIES.map((category) => (
          <Link
            key={category.slug}
            href={`/browse?subject=${encodeURIComponent(category.subjectFilter)}`}
            className="bookbridge-card group flex flex-col justify-between p-6 hover:border-brand-600/40 hover:shadow-md"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <BookOpen className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-serif text-xl font-semibold text-ink-900 group-hover:text-brand-600">
                {category.title}
              </h2>
              <p className="mt-1.5 text-sm text-ink-700">{category.subtitle}</p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-paper-100 pt-4 text-xs font-medium text-ink-500">
              <span>{category.examples}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-brand-600" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
