'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookCopy,
  GraduationCap,
  Heart,
  HeartHandshake,
  LayoutDashboard,
  MessageSquare,
  Package,
  Repeat,
  Settings,
  Shield,
} from 'lucide-react';
import { useAuth } from './auth-provider';
import { EmptyState, LoadingSpinner } from './state-banners';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/listings', label: 'My Listings', icon: BookCopy },
  { href: '/dashboard/orders', label: 'Orders', icon: Package },
  { href: '/dashboard/donations', label: 'Donations', icon: HeartHandshake },
  { href: '/dashboard/exchanges', label: 'Exchanges', icon: Repeat },
  { href: '/dashboard/wishlist', label: 'Wishlist', icon: Heart },
  { href: '/dashboard/messages', label: 'Messages', icon: MessageSquare },
  { href: '/dashboard/verification', label: 'Student ID', icon: GraduationCap },
  { href: '/dashboard/profile', label: 'Profile', icon: Settings },
];

export function DashboardShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="bookbridge-container py-12">
        <LoadingSpinner label="Loading workspace..." />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="bookbridge-container max-w-2xl py-12">
        <EmptyState
          title="Sign in required"
          description="Please sign in to access your BOOKBRIDGE listings, requests, messages, and profile."
          action={
            <div className="flex gap-3">
              <Link href="/login" className="bookbridge-btn-primary">
                Sign In
              </Link>
              <Link href="/register" className="bookbridge-btn-secondary">
                Create Account
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="bookbridge-container py-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="bookbridge-card p-3">
            <nav className="flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard'
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-brand-600 text-white'
                        : 'text-ink-700 hover:bg-paper-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              {user.roles.includes('ADMIN') || user.roles.includes('SUPER_ADMIN') ? (
                <Link
                  href="/admin"
                  className="inline-flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-amberwarm-600 hover:bg-amberwarm-100/60"
                >
                  <Shield className="h-4 w-4" />
                  <span>Admin Moderation</span>
                </Link>
              ) : null}
            </nav>
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-9">
          <div className="border-b border-paper-200 pb-4">
            <h1 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl">{title}</h1>
            {subtitle ? <p className="mt-1 text-sm text-ink-500">{subtitle}</p> : null}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
