'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { APP_ROUTES, IS_APP_LIVE } from '@/lib/site-config';
import { AppLink } from './app-link';
import { BookBridgeMark } from './bookbridge-artwork';

const NAV_ITEMS = [
  { label: 'Home', href: '/', external: false },
  { label: 'How It Works', href: '/how-it-works', external: false },
  { label: 'Explore Books', href: APP_ROUTES.browse, external: IS_APP_LIVE },
  { label: 'About', href: '/about', external: false },
] as const;

export function SiteNavbar() {
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const mobileOpen = openForPath === pathname;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenForPath(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-paper-200/80 bg-paper-50/90 backdrop-blur-md">
      <div className="bb-container flex h-[4.25rem] items-center justify-between gap-4">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600 focus-visible:ring-offset-2"
        >
          <BookBridgeMark className="h-9 w-9 shrink-0 transition-transform duration-200 group-hover:scale-105" />
          <div className="flex flex-col leading-none">
            <span className="font-serif text-xl font-bold tracking-tight text-ink-900">
              BookBridge
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-bridge-700">
              Reader Network
            </span>
          </div>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = !item.external && pathname === item.href;
            const classes = `relative inline-flex items-center gap-1 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600 ${
              isActive
                ? 'bg-bridge-50 font-semibold text-bridge-700'
                : 'text-ink-700 hover:bg-paper-100 hover:text-ink-900'
            }`;

            if (item.external) {
              return (
                <a key={item.label} href={item.href} className={classes}>
                  <span>{item.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-ink-500" aria-hidden="true" />
                </a>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={classes}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <AppLink
            href={APP_ROUTES.login}
            className="rounded-xl px-3.5 py-2 text-sm font-semibold text-ink-700 transition-colors hover:bg-paper-100 hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600"
          >
            Login
          </AppLink>
          <AppLink href={APP_ROUTES.register} className="bb-btn-primary px-4 py-2.5">
            Get Started
          </AppLink>
        </div>

        <button
          type="button"
          onClick={() => setOpenForPath(mobileOpen ? null : pathname)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-paper-200 bg-white text-ink-900 transition-colors hover:bg-paper-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bridge-600 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        id="mobile-nav-drawer"
        className={`overflow-hidden border-t border-paper-200 bg-paper-50 transition-all duration-200 md:hidden ${
          mobileOpen ? 'max-h-[420px] opacity-100' : 'max-h-0 border-t-0 opacity-0'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div className="bb-container flex flex-col gap-1.5 py-4">
          {NAV_ITEMS.map((item) => {
            const isActive = !item.external && pathname === item.href;
            const classes = `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-bridge-50 font-semibold text-bridge-700'
                : 'text-ink-700 hover:bg-paper-100 hover:text-ink-900'
            }`;

            return item.external ? (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setOpenForPath(null)}
                tabIndex={mobileOpen ? 0 : -1}
                className={classes}
              >
                <span>{item.label}</span>
                <ArrowUpRight className="h-4 w-4 text-ink-500" aria-hidden="true" />
              </a>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setOpenForPath(null)}
                tabIndex={mobileOpen ? 0 : -1}
                aria-current={isActive ? 'page' : undefined}
                className={classes}
              >
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="my-2 border-t border-paper-200" />

          <div className="grid grid-cols-2 gap-2.5">
            <AppLink
              href={APP_ROUTES.login}
              onClick={() => setOpenForPath(null)}
              tabIndex={mobileOpen ? 0 : -1}
              className="bb-btn-secondary py-2.5 text-center"
            >
              Login
            </AppLink>
            <AppLink
              href={APP_ROUTES.register}
              onClick={() => setOpenForPath(null)}
              tabIndex={mobileOpen ? 0 : -1}
              className="bb-btn-primary py-2.5 text-center"
            >
              Get Started
            </AppLink>
          </div>
        </div>
      </div>
    </header>
  );
}
