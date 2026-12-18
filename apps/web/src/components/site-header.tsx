'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PlusCircle,
  Search,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from './auth-provider';

export function SiteHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = (active: boolean) =>
    `relative py-1 transition-colors hover:text-brand-600 ${
      active
        ? 'font-semibold text-brand-700 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-amberwarm-500'
        : ''
    }`;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/browse?q=${encodeURIComponent(trimmed)}` : '/browse');
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-paper-200/90 bg-paper-50/90 shadow-2xs backdrop-blur-md">
      <div className="bookbridge-container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="group flex items-center gap-2.5 text-ink-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <BookOpen className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-bold tracking-tight">BOOKBRIDGE</span>
          </Link>

          <nav className="hidden items-center gap-5 text-sm font-medium text-ink-700 lg:flex">
            <Link href="/browse" className={navLinkClass(pathname === '/browse')}>
              Browse
            </Link>
            <Link href="/categories" className={navLinkClass(pathname === '/categories')}>
              Categories
            </Link>
            <Link href="/browse?listingType=DONATION" className="transition-colors hover:text-brand-600">
              Donate
            </Link>
            <Link href="/browse?listingType=EXCHANGE" className="transition-colors hover:text-brand-600">
              Exchange
            </Link>
          </nav>
        </div>

        <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:flex">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, author, ISBN, exam..."
              aria-label="Search books"
              className="w-full rounded-lg border border-paper-300 bg-white py-2 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-500 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
            />
          </div>
        </form>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link href="/sell" className="bookbridge-btn-secondary py-2">
            <PlusCircle className="h-4 w-4 text-brand-600" />
            <span>List a Book</span>
          </Link>

          {user ? (
            <>
              <Link
                href="/dashboard/wishlist"
                aria-label="Wishlist"
                className="rounded-lg p-2 text-ink-700 hover:bg-paper-100 hover:text-brand-600"
              >
                <Heart className="h-5 w-5" />
              </Link>
              <Link
                href="/dashboard/messages"
                aria-label="Messages"
                className="rounded-lg p-2 text-ink-700 hover:bg-paper-100 hover:text-brand-600"
              >
                <MessageSquare className="h-5 w-5" />
              </Link>
              <Link
                href="/dashboard"
                className="bookbridge-btn-primary py-2"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span>{user.name.split(' ')[0]}</span>
              </Link>
              {user.roles.includes('ADMIN') || user.roles.includes('SUPER_ADMIN') ? (
                <Link
                  href="/admin"
                  aria-label="Admin Dashboard"
                  className="rounded-lg border border-paper-300 p-2 text-ink-700 hover:bg-paper-100"
                >
                  <Shield className="h-4 w-4 text-amberwarm-600" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={() => void logout()}
                aria-label="Sign out"
                className="rounded-lg p-2 text-ink-500 hover:bg-paper-100 hover:text-ink-900"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="px-3 py-2 text-sm font-semibold text-ink-700 hover:text-brand-600">
                Sign In
              </Link>
              <Link href="/register" className="bookbridge-btn-primary py-2">
                Join Free
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="rounded-lg p-2 text-ink-700 hover:bg-paper-100 md:hidden"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-paper-200 bg-paper-50 px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="mb-4 flex gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search books, ISBN, course..."
              className="bookbridge-input"
            />
            <button type="submit" className="bookbridge-btn-primary shrink-0">
              Go
            </button>
          </form>
          <div className="flex flex-col gap-2 text-sm font-medium">
            <Link href="/browse" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-paper-100">
              Browse Books
            </Link>
            <Link href="/categories" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-paper-100">
              Categories
            </Link>
            <Link href="/browse?listingType=DONATION" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-paper-100">
              Donate / Free Books
            </Link>
            <Link href="/browse?listingType=EXCHANGE" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-paper-100">
              Book Exchange
            </Link>
            <Link href="/sell" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-brand-700 hover:bg-paper-100">
              List a Book
            </Link>
            <div className="my-2 border-t border-paper-200" />
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 hover:bg-paper-100">
                  Dashboard ({user.name})
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void logout();
                    setMobileOpen(false);
                  }}
                  className="rounded-lg px-3 py-2 text-left text-red-700 hover:bg-red-50"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)} className="bookbridge-btn-secondary flex-1">
                  Sign In
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="bookbridge-btn-primary flex-1">
                  Join Free
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
