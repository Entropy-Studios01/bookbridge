'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { CONDITION_LABELS, LISTING_TYPE_STYLES } from '@/components/listing-card';
import { EmptyState, ErrorBanner, LoadingSpinner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi, resolveMediaUrl } from '@/lib/api-client';
import type { FulfilmentMethod, Listing } from '@/lib/types';

export default function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [listing, setListing] = useState<Listing | null>(null);
  const [myExchangeListings, setMyExchangeListings] = useState<Listing[]>([]);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [savedHeart, setSavedHeart] = useState(false);

  const [fulfilmentMethod, setFulfilmentMethod] = useState<FulfilmentMethod>('PICKUP');
  const [requestNote, setRequestNote] = useState('');
  const [offeredListingId, setOfferedListingId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Misleading description or condition');
  const [reportDetails, setReportDetails] = useState('');

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await bookbridgeApi.getListing(id);
        if (mounted) {
          setListing(data);
          if (!data.pickupAvailable && data.shippingAvailable) {
            setFulfilmentMethod('SHIPPING');
          }
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : 'Unable to load listing');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (id) void load();
    return () => {
      mounted = false;
    };
  }, [id]);

  useEffect(() => {
    if (!user || listing?.listingType !== 'EXCHANGE') return;
    bookbridgeApi
      .getMyListings()
      .then((rows) => {
        const available = rows.filter((r) => r.status === 'AVAILABLE' && r.id !== listing.id);
        setMyExchangeListings(available);
        if (available[0]) setOfferedListingId(available[0].id);
      })
      .catch(() => undefined);
  }, [user, listing?.id, listing?.listingType]);

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    if (!listing) return;
    setSubmitting(true);
    setActionError(null);
    setActionSuccess(null);
    try {
      if (listing.listingType === 'EXCHANGE') {
        if (!offeredListingId) {
          throw new Error('Select one of your available listings to propose an exchange.');
        }
        await bookbridgeApi.proposeExchange(listing.id, {
          offeredListingId,
          message: requestNote.trim() || undefined,
        });
        setActionSuccess('Exchange proposal sent! Track status in Dashboard → Exchanges.');
      } else {
        await bookbridgeApi.createRequest(listing.id, {
          fulfilmentMethod,
          note: requestNote.trim() || undefined,
        });
        setActionSuccess(
          listing.listingType === 'DONATION'
            ? 'Donation request sent to the donor!'
            : 'Purchase request sent to the seller!',
        );
      }
      setRequestNote('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartChat = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!listing) return;
    setActionError(null);
    try {
      const conv = await bookbridgeApi.startConversation(listing.id);
      router.push(`/dashboard/messages?conversationId=${conv.id}`);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not open chat');
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    if (!listing) return;
    setActionError(null);
    try {
      await bookbridgeApi.addToWishlist(listing.id);
      setSavedHeart(true);
      setActionSuccess('Saved to your wishlist.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not save to wishlist');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push('/login');
      return;
    }
    if (!listing) return;
    setActionError(null);
    try {
      await bookbridgeApi.submitReport({
        targetType: 'LISTING',
        targetId: listing.id,
        reason: reportReason,
        details: reportDetails.trim() || undefined,
      });
      setReportOpen(false);
      setReportDetails('');
      setActionSuccess('Report submitted for moderator review.');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not submit report');
    }
  };

  if (loading) {
    return (
      <div className="bookbridge-container py-12">
        <LoadingSpinner label="Loading book details..." />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="bookbridge-container space-y-6 py-12">
        <Link href="/browse" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Back to browse
        </Link>
        {error ? <ErrorBanner message={error} /> : null}
        <EmptyState
          title="Listing unavailable"
          description="This listing may have been removed, completed, or the database is not connected yet."
        />
      </div>
    );
  }

  const typeMeta = LISTING_TYPE_STYLES[listing.listingType];
  const isOwner = user?.id === listing.owner.id;
  const activeUrl = resolveMediaUrl(listing.images[activeImageIdx]?.imageUrl);

  return (
    <div className="bookbridge-container py-10">
      <Link
        href="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-700 hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Back to listings
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Photos + Metadata */}
        <div className="space-y-6 lg:col-span-7">
          <div className="bookbridge-card overflow-hidden">
            <div className="aspect-[4/3] w-full bg-paper-100">
              {activeUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={activeUrl} alt={listing.title} className="h-full w-full object-contain" />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-500">
                  <BookOpen className="h-12 w-12 text-brand-600/60" />
                  <span className="text-sm">No photos uploaded yet</span>
                </div>
              )}
            </div>
            {listing.images.length > 1 ? (
              <div className="flex gap-2 overflow-x-auto border-t border-paper-200 p-3">
                {listing.images.map((img, idx) => {
                  const thumbUrl = resolveMediaUrl(img.imageUrl);
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${
                        idx === activeImageIdx ? 'border-brand-600' : 'border-transparent'
                      }`}
                    >
                      {thumbUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumbUrl} alt="" className="h-full w-full object-cover" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          <div className="bookbridge-card p-6">
            <h2 className="font-serif text-xl font-semibold text-ink-900">Book Details</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-ink-700">
              {listing.description}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-paper-200 pt-5 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-ink-500">Author</dt>
                <dd className="font-medium text-ink-900">{listing.author}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Condition</dt>
                <dd className="font-medium text-ink-900">{CONDITION_LABELS[listing.condition]}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Subject</dt>
                <dd className="font-medium text-ink-900">{listing.subject}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Language</dt>
                <dd className="font-medium text-ink-900">{listing.language}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Edition</dt>
                <dd className="font-medium text-ink-900">{listing.edition || 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">ISBN</dt>
                <dd className="font-medium text-ink-900">{listing.isbn || 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Publisher</dt>
                <dd className="font-medium text-ink-900">{listing.publisher || 'Not specified'}</dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Course / Exam</dt>
                <dd className="font-medium text-ink-900">
                  {listing.courseOrExam || 'General'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Quantity</dt>
                <dd className="font-medium text-ink-900">{listing.quantity}</dd>
              </div>
            </dl>

            {listing.listingType === 'EXCHANGE' && listing.wantedExchangeNotes ? (
              <div className="mt-5 rounded-lg border border-amber-200 bg-amberwarm-100/60 p-4 text-sm">
                <strong className="text-ink-900">Looking for in exchange:</strong>
                <p className="mt-1 text-ink-700">{listing.wantedExchangeNotes}</p>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right: Actions + Seller Card */}
        <div className="space-y-5 lg:col-span-5">
          <div className="bookbridge-card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${typeMeta.badgeClass}`}>
                {typeMeta.label}
              </span>
              <span className="rounded-full bg-paper-100 px-3 py-1 text-xs font-medium text-ink-700">
                Status: {listing.status}
              </span>
            </div>

            <h1 className="mt-3 font-serif text-2xl font-bold text-ink-900">{listing.title}</h1>
            <p className="mt-1 text-sm text-ink-500">by {listing.author}</p>

            <div className="mt-4 border-y border-paper-200 py-4">
              {listing.listingType === 'SALE' ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-bold text-ink-900">
                    ₹{listing.priceInr ?? 0}
                  </span>
                  {listing.negotiable ? (
                    <span className="text-xs font-medium text-brand-600">Price negotiable</span>
                  ) : null}
                </div>
              ) : listing.listingType === 'DONATION' ? (
                <div className="text-xl font-bold text-emerald-700">Free Donation</div>
              ) : (
                <div className="text-xl font-bold text-amberwarm-600">Open to Book Exchange</div>
              )}

              <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-700">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-brand-600" />
                  {listing.city}, {listing.state}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-4 w-4 text-brand-600" />
                  {[
                    listing.pickupAvailable ? 'Local pickup' : null,
                    listing.shippingAvailable ? 'Shipping available' : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-3">
              {actionError ? <ErrorBanner message={actionError} /> : null}
              {actionSuccess ? <SuccessBanner message={actionSuccess} /> : null}

              {isOwner ? (
                <Link
                  href={`/dashboard/listings/${listing.id}/edit`}
                  className="bookbridge-btn-primary w-full"
                >
                  Edit / Manage This Listing
                </Link>
              ) : (
                <form onSubmit={handleRequestSubmit} className="space-y-3">
                  {listing.listingType === 'EXCHANGE' ? (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-700">
                        Your Book to Offer in Exchange
                      </label>
                      {myExchangeListings.length > 0 ? (
                        <select
                          value={offeredListingId}
                          onChange={(e) => setOfferedListingId(e.target.value)}
                          className="bookbridge-input"
                        >
                          {myExchangeListings.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.title} ({CONDITION_LABELS[item.condition]})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <p className="rounded-lg border border-paper-200 bg-paper-50 p-3 text-xs text-ink-700">
                          You need an available listing to propose an exchange.{' '}
                          <Link href="/sell?type=EXCHANGE" className="font-semibold text-brand-600 underline">
                            Create one first
                          </Link>
                          .
                        </p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-ink-700">
                        Fulfilment Preference
                      </label>
                      <select
                        value={fulfilmentMethod}
                        onChange={(e) => setFulfilmentMethod(e.target.value as FulfilmentMethod)}
                        className="bookbridge-input"
                      >
                        {listing.pickupAvailable ? (
                          <option value="PICKUP">In-person Pickup</option>
                        ) : null}
                        {listing.shippingAvailable ? (
                          <option value="SHIPPING">Shipping Arrangement</option>
                        ) : null}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-xs font-medium text-ink-700">
                      {listing.listingType === 'DONATION'
                        ? 'Short Reason & Pickup Note'
                        : 'Message / Note (optional)'}
                    </label>
                    <textarea
                      rows={3}
                      value={requestNote}
                      onChange={(e) => setRequestNote(e.target.value)}
                      placeholder={
                        listing.listingType === 'DONATION'
                          ? 'Mention your course/exam and when you can collect the book.'
                          : 'Share preferred timing or questions about the book.'
                      }
                      className="bookbridge-input"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || listing.status !== 'AVAILABLE'}
                    className="bookbridge-btn-primary w-full"
                  >
                    {submitting
                      ? 'Submitting...'
                      : listing.listingType === 'DONATION'
                        ? 'Request Donated Book'
                        : listing.listingType === 'EXCHANGE'
                          ? 'Propose Book Exchange'
                          : 'Send Purchase Request'}
                  </button>
                </form>
              )}

              {!isOwner ? (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button type="button" onClick={handleStartChat} className="bookbridge-btn-secondary">
                    <MessageSquare className="h-4 w-4 text-brand-600" /> Chat
                  </button>
                  <button
                    type="button"
                    onClick={handleWishlist}
                    className={`bookbridge-btn-secondary ${
                      savedHeart ? 'border-amberwarm-500/40 bg-amberwarm-100/60 text-amberwarm-600' : ''
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 text-amberwarm-600 ${
                        savedHeart ? 'bb-heart-pop fill-amberwarm-500' : ''
                      }`}
                    />{' '}
                    {savedHeart ? 'Saved' : 'Save'}
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Seller / Donor Card */}
          <div className="bookbridge-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-500">
                  Listed By
                </p>
                <Link
                  href={`/users/${listing.owner.id}`}
                  className="mt-1 block font-serif text-lg font-semibold text-ink-900 hover:text-brand-600"
                >
                  {listing.owner.name}
                </Link>
                <p className="text-xs text-ink-500">
                  {[listing.owner.city, listing.owner.state].filter(Boolean).join(', ') ||
                    `${listing.city}, ${listing.state}`}
                </p>
              </div>
              {listing.owner.emailVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
                  <ShieldCheck className="h-4 w-4" /> Verified
                </span>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-paper-100 pt-3 text-xs">
              <Link href={`/users/${listing.owner.id}`} className="font-semibold text-brand-600">
                View public profile &amp; reviews
              </Link>
              <button
                type="button"
                onClick={() => setReportOpen(!reportOpen)}
                className="inline-flex items-center gap-1 text-ink-500 hover:text-red-700"
              >
                <Flag className="h-3.5 w-3.5" /> Report
              </button>
            </div>

            {reportOpen ? (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-2.5 border-t border-paper-200 pt-4">
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="bookbridge-input text-xs"
                >
                  <option>Misleading description or condition</option>
                  <option>Suspected pirated or counterfeit copy</option>
                  <option>Spam or suspicious pricing</option>
                  <option>Inappropriate content</option>
                </select>
                <textarea
                  rows={2}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Optional details for moderators..."
                  className="bookbridge-input text-xs"
                />
                <button type="submit" className="bookbridge-btn-secondary w-full text-xs text-red-700">
                  Submit Report
                </button>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
