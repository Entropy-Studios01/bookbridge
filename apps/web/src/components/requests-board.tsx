'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Star } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { EmptyState, ErrorBanner, LoadingSpinner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { OrderRequestItem, PaymentTransactionItem } from '@/lib/types';

export function RequestsBoard({ mode }: { mode: 'PURCHASE' | 'DONATION' }) {
  const { user } = useAuth();
  const [outgoing, setOutgoing] = useState<OrderRequestItem[]>([]);
  const [incoming, setIncoming] = useState<OrderRequestItem[]>([]);
  const [paymentsByOrder, setPaymentsByOrder] = useState<Record<string, PaymentTransactionItem>>({});
  const [activePayment, setActivePayment] = useState<PaymentTransactionItem | null>(null);
  const [providerPaymentId, setProviderPaymentId] = useState('');
  const [providerSignature, setProviderSignature] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [reviewTargetId, setReviewTargetId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [outRows, inRows, paymentRows] = await Promise.all([
        bookbridgeApi.getMyRequests(),
        bookbridgeApi.getIncomingRequests(),
        mode === 'PURCHASE' ? bookbridgeApi.getMyPayments().catch(() => []) : Promise.resolve([]),
      ]);
      setOutgoing(outRows.filter((r) => r.requestType === mode));
      setIncoming(inRows.filter((r) => r.requestType === mode));
      const nextMap: Record<string, PaymentTransactionItem> = {};
      for (const tx of paymentRows) {
        if (!nextMap[tx.orderId]) nextMap[tx.orderId] = tx;
      }
      setPaymentsByOrder(nextMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load requests');
    } finally {
      setLoading(false);
    }
  }, [mode, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([
      bookbridgeApi.getMyRequests(),
      bookbridgeApi.getIncomingRequests(),
      mode === 'PURCHASE' ? bookbridgeApi.getMyPayments().catch(() => []) : Promise.resolve([]),
    ])
      .then(([outRows, inRows, paymentRows]) => {
        if (!active) return;
        setOutgoing(outRows.filter((r) => r.requestType === mode));
        setIncoming(inRows.filter((r) => r.requestType === mode));
        const nextMap: Record<string, PaymentTransactionItem> = {};
        for (const tx of paymentRows) {
          if (!nextMap[tx.orderId]) nextMap[tx.orderId] = tx;
        }
        setPaymentsByOrder(nextMap);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load requests');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, user]);

  const transition = async (id: string, status: string) => {
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.updateRequestStatus(id, status);
      setSuccess(`Status updated to ${status}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  };

  const initiatePayment = async (orderId: string) => {
    setError(null);
    setSuccess(null);
    try {
      const idempotencyKey = `web-order-${orderId}`;
      const res = await bookbridgeApi.initiateOrderPayment(orderId, idempotencyKey);
      setActivePayment(res);
      setProviderPaymentId('');
      setProviderSignature('');
      setSuccess(`Gateway order created (${res.providerOrderId}). Complete verification below.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment initiation failed');
    }
  };

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayment) return;
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.verifyOrderPayment({
        providerOrderId: activePayment.providerOrderId,
        providerPaymentId: providerPaymentId.trim(),
        providerSignature: providerSignature.trim(),
      });
      setActivePayment(null);
      setProviderPaymentId('');
      setProviderSignature('');
      setSuccess('Payment signature verified and order confirmed.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment verification failed');
    }
  };

  const handleReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTargetId) return;
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.submitReview({
        orderRequestId: reviewTargetId,
        rating,
        comment: comment.trim() || undefined,
      });
      setReviewTargetId(null);
      setComment('');
      setSuccess('Thank you! Your review has been published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit review');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-ink-900">
          {mode === 'DONATION' ? 'Incoming Donation Requests (You as Donor)' : 'Incoming Buyer Orders (You as Seller)'}
        </h2>
        {incoming.length > 0 ? (
          <div className="space-y-3">
            {incoming.map((req) => (
              <div key={req.id} className="bookbridge-card space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <Link
                      href={`/books/${req.listingId}`}
                      className="font-serif text-lg font-semibold text-ink-900 hover:text-brand-600"
                    >
                      {req.listing?.title ?? 'Book Listing'}
                    </Link>
                    <p className="text-xs text-ink-500">
                      From: {req.requester?.name ?? 'Reader'} · {req.fulfilmentMethod} · Status:{' '}
                      <strong>{req.status}</strong>
                    </p>
                    {req.note ? <p className="mt-2 text-sm text-ink-700">&ldquo;{req.note}&rdquo;</p> : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {req.status === 'REQUESTED' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void transition(req.id, 'ACCEPTED')}
                          className="bookbridge-btn-primary py-1.5 text-xs"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => void transition(req.id, 'CANCELLED')}
                          className="bookbridge-btn-secondary py-1.5 text-xs text-red-700"
                        >
                          Decline
                        </button>
                      </>
                    ) : null}
                    {req.status === 'ACCEPTED' || req.status === 'CONFIRMED' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void transition(req.id, 'READY_FOR_PICKUP')}
                          className="bookbridge-btn-primary py-1.5 text-xs"
                        >
                          Ready for Pickup
                        </button>
                        <button
                          type="button"
                          onClick={() => void transition(req.id, 'SHIPPED')}
                          className="bookbridge-btn-secondary py-1.5 text-xs"
                        >
                          Mark Shipped
                        </button>
                      </>
                    ) : null}
                    {req.status === 'READY_FOR_PICKUP' || req.status === 'SHIPPED' ? (
                      <button
                        type="button"
                        onClick={() => void transition(req.id, 'COMPLETED')}
                        className="bookbridge-btn-primary py-1.5 text-xs"
                      >
                        Confirm Completed
                      </button>
                    ) : null}
                    {req.status === 'COMPLETED' ? (
                      <button
                        type="button"
                        onClick={() => setReviewTargetId(req.id)}
                        className="bookbridge-btn-secondary py-1.5 text-xs"
                      >
                        <Star className="h-3.5 w-3.5 text-amberwarm-600" /> Leave Review
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No incoming requests"
            description="Requests from buyers or receivers on your listings will appear here."
          />
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-ink-900">
          {mode === 'DONATION' ? 'Your Donation Requests (You as Receiver)' : 'Your Purchase Orders (You as Buyer)'}
        </h2>
        {outgoing.length > 0 ? (
          <div className="space-y-3">
            {outgoing.map((req) => (
              <div key={req.id} className="bookbridge-card flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <Link
                    href={`/books/${req.listingId}`}
                    className="font-serif text-lg font-semibold text-ink-900 hover:text-brand-600"
                  >
                    {req.listing?.title ?? 'Book Listing'}
                  </Link>
                  <p className="text-xs text-ink-500">
                    Owner: {req.owner?.name ?? 'User'} · {req.fulfilmentMethod} · Status:{' '}
                    <strong>{req.status}</strong>
                    {paymentsByOrder[req.id]
                      ? ` · Payment: ${paymentsByOrder[req.id].status} (₹${paymentsByOrder[req.id].amountInr})`
                      : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {mode === 'PURCHASE' &&
                  (req.status === 'REQUESTED' || req.status === 'ACCEPTED') ? (
                    <button
                      type="button"
                      onClick={() => void initiatePayment(req.id)}
                      className="bookbridge-btn-primary py-1.5 text-xs"
                    >
                      Pay Online
                    </button>
                  ) : null}
                  {req.status === 'REQUESTED' || req.status === 'ACCEPTED' ? (
                    <button
                      type="button"
                      onClick={() => void transition(req.id, 'CANCELLED')}
                      className="bookbridge-btn-secondary py-1.5 text-xs text-red-700"
                    >
                      Cancel
                    </button>
                  ) : null}
                  {req.status === 'READY_FOR_PICKUP' || req.status === 'SHIPPED' ? (
                    <button
                      type="button"
                      onClick={() => void transition(req.id, 'COMPLETED')}
                      className="bookbridge-btn-primary py-1.5 text-xs"
                    >
                      Confirm Received
                    </button>
                  ) : null}
                  {req.status === 'COMPLETED' ? (
                    <button
                      type="button"
                      onClick={() => setReviewTargetId(req.id)}
                      className="bookbridge-btn-secondary py-1.5 text-xs"
                    >
                      <Star className="h-3.5 w-3.5 text-amberwarm-600" /> Leave Review
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No outgoing requests"
            description="Browse listings to send a purchase or donation request."
          />
        )}
      </section>

      {activePayment ? (
        <form onSubmit={handleVerifyPayment} className="bookbridge-card space-y-3 p-5">
          <h3 className="font-serif text-lg font-semibold text-ink-900">
            Verify Gateway Payment ({activePayment.providerOrderId})
          </h3>
          <p className="text-xs text-ink-600">
            Amount: ₹{activePayment.amountInr} {activePayment.currency}. Enter the Razorpay payment ID and HMAC signature returned by checkout.
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={providerPaymentId}
              onChange={(e) => setProviderPaymentId(e.target.value)}
              placeholder="pay_..."
              className="bookbridge-input"
            />
            <input
              type="text"
              required
              value={providerSignature}
              onChange={(e) => setProviderSignature(e.target.value)}
              placeholder="HMAC SHA-256 signature"
              className="bookbridge-input"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="bookbridge-btn-primary text-xs">
              Verify Payment
            </button>
            <button
              type="button"
              onClick={() => setActivePayment(null)}
              className="bookbridge-btn-secondary text-xs"
            >
              Close
            </button>
          </div>
        </form>
      ) : null}

      {reviewTargetId ? (
        <form onSubmit={handleReview} className="bookbridge-card space-y-3 p-5">
          <h3 className="font-serif text-lg font-semibold text-ink-900">Submit Review</h3>
          <div className="flex items-center gap-3">
            <label className="text-xs font-medium text-ink-700">Rating (1–5)</label>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="bookbridge-input w-28"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share honest feedback about book condition and coordination..."
            className="bookbridge-input"
          />
          <div className="flex gap-2">
            <button type="submit" className="bookbridge-btn-primary text-xs">
              Publish Review
            </button>
            <button
              type="button"
              onClick={() => setReviewTargetId(null)}
              className="bookbridge-btn-secondary text-xs"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
