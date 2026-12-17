'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, BookCopy, Heart, MessageSquare, Package } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { EmptyState, ErrorBanner, LoadingSpinner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { NotificationItem } from '@/lib/types';

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [counts, setCounts] = useState({ listings: 0, requests: 0, wishlist: 0, chats: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [listings, requests, wishlist, chats, notifs] = await Promise.all([
          bookbridgeApi.getMyListings(),
          bookbridgeApi.getMyRequests(),
          bookbridgeApi.getWishlist(),
          bookbridgeApi.getConversations(),
          bookbridgeApi.getNotifications(),
        ]);
        if (mounted) {
          setCounts({
            listings: listings.length,
            requests: requests.length,
            wishlist: wishlist.length,
            chats: chats.length,
          });
          setNotifications(notifs);
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load summary');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [user]);

  const markRead = async (id: string) => {
    await bookbridgeApi.markNotificationRead(id).catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)),
    );
  };

  return (
    <DashboardShell
      title={`Welcome, ${user?.name ?? 'Reader'}`}
      subtitle="Overview of your listings, requests, chats, and notifications."
    >
      {error ? <ErrorBanner message={error} /> : null}
      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Link href="/dashboard/listings" className="bookbridge-card p-4 hover:border-brand-600/40">
              <BookCopy className="h-5 w-5 text-brand-600" />
              <div className="mt-2 text-2xl font-bold text-ink-900">{counts.listings}</div>
              <div className="text-xs text-ink-500">My Listings</div>
            </Link>
            <Link href="/dashboard/orders" className="bookbridge-card p-4 hover:border-brand-600/40">
              <Package className="h-5 w-5 text-brand-600" />
              <div className="mt-2 text-2xl font-bold text-ink-900">{counts.requests}</div>
              <div className="text-xs text-ink-500">Requests &amp; Orders</div>
            </Link>
            <Link href="/dashboard/wishlist" className="bookbridge-card p-4 hover:border-brand-600/40">
              <Heart className="h-5 w-5 text-amberwarm-600" />
              <div className="mt-2 text-2xl font-bold text-ink-900">{counts.wishlist}</div>
              <div className="text-xs text-ink-500">Wishlist</div>
            </Link>
            <Link href="/dashboard/messages" className="bookbridge-card p-4 hover:border-brand-600/40">
              <MessageSquare className="h-5 w-5 text-brand-600" />
              <div className="mt-2 text-2xl font-bold text-ink-900">{counts.chats}</div>
              <div className="text-xs text-ink-500">Conversations</div>
            </Link>
          </div>

          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-brand-600" />
              <h2 className="font-serif text-xl font-semibold text-ink-900">Notifications</h2>
            </div>

            {notifications.length > 0 ? (
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`bookbridge-card flex items-center justify-between gap-4 p-4 ${
                      n.readAt ? 'opacity-70' : 'border-brand-600/40'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-ink-900">
                        {n.type.replaceAll('_', ' ')}
                      </p>
                      <p className="text-xs text-ink-500">
                        {new Date(n.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                    {!n.readAt ? (
                      <button
                        type="button"
                        onClick={() => void markRead(n.id)}
                        className="bookbridge-btn-secondary py-1.5 text-xs"
                      >
                        Mark read
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No notifications yet"
                description="Order updates, donation responses, exchange proposals, and new chat messages appear here."
              />
            )}
          </section>
        </>
      )}
    </DashboardShell>
  );
}
