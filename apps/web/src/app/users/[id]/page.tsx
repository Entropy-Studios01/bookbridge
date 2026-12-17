'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Calendar, MapPin, ShieldCheck, Star } from 'lucide-react';
import { EmptyState, ErrorBanner, LoadingSpinner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { PublicUserProfile, UserReviewsSummary } from '@/lib/types';

export default function PublicUserProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<PublicUserProfile | null>(null);
  const [reviews, setReviews] = useState<UserReviewsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [userRes, reviewRes] = await Promise.all([
          bookbridgeApi.getPublicProfile(id),
          bookbridgeApi.getUserReviews(id),
        ]);
        if (mounted) {
          setProfile(userRes);
          setReviews(reviewRes);
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load profile');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (id) void load();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="bookbridge-container py-12">
        <LoadingSpinner label="Loading reader profile..." />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="bookbridge-container space-y-6 py-12">
        {error ? <ErrorBanner message={error} /> : null}
        <EmptyState
          title="Profile not found"
          description="This reader profile is unavailable or the database is not connected yet."
        />
      </div>
    );
  }

  return (
    <div className="bookbridge-container max-w-4xl py-10">
      <div className="bookbridge-card p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-serif text-3xl font-bold text-ink-900">{profile.name}</h1>
              {profile.emailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                  <ShieldCheck className="h-4 w-4" /> Verified Email
                </span>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-4 text-sm text-ink-500">
              {profile.city || profile.state ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" />
                  {[profile.city, profile.state].filter(Boolean).join(', ')}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" />
                Member since {new Date(profile.memberSince).toLocaleDateString('en-IN')}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-paper-200 bg-paper-50 px-4 py-3 text-center">
            <div className="flex items-center justify-center gap-1 text-lg font-bold text-ink-900">
              <Star className="h-5 w-5 fill-amberwarm-500 text-amberwarm-500" />
              <span>{reviews?.averageRating ?? '—'}</span>
            </div>
            <p className="text-xs text-ink-500">
              {reviews?.totalReviews ?? 0} verified review
              {reviews?.totalReviews === 1 ? '' : 's'}
            </p>
          </div>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="font-serif text-2xl font-bold text-ink-900">Community Reviews</h2>
        <div className="mt-4 space-y-3">
          {reviews && reviews.items.length > 0 ? (
            reviews.items.map((rev) => (
              <div key={rev.id} className="bookbridge-card p-5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-ink-900">{rev.reviewer.name}</span>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-amberwarm-600">
                    <Star className="h-4 w-4 fill-amberwarm-500 text-amberwarm-500" />
                    {rev.rating}/5
                  </span>
                </div>
                {rev.comment ? (
                  <p className="mt-2 text-sm text-ink-700">{rev.comment}</p>
                ) : null}
              </div>
            ))
          ) : (
            <EmptyState
              title="No reviews yet"
              description="Reviews appear only after completed book sales, donations, or exchanges."
            />
          )}
        </div>
      </section>
    </div>
  );
}
