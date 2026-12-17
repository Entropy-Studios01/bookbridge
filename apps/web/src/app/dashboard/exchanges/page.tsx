'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { EmptyState, ErrorBanner, LoadingSpinner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { ExchangeProposalItem } from '@/lib/types';

export default function ExchangesPage() {
  const { user } = useAuth();
  const [proposals, setProposals] = useState<ExchangeProposalItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const rows = await bookbridgeApi.getMyExchangeProposals();
      setProposals(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load exchanges');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    bookbridgeApi
      .getMyExchangeProposals()
      .then((rows) => {
        if (active) setProposals(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load exchanges');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const updateStatus = async (id: string, status: string) => {
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.updateExchangeStatus(id, status);
      setSuccess('Exchange status updated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update proposal');
    }
  };

  return (
    <DashboardShell
      title="Exchange Proposals"
      subtitle="Proposals are confirmed only when both readers accept and confirm completion."
    >
      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      <div className="rounded-xl border border-amber-200 bg-amberwarm-100/50 p-4 text-xs text-ink-800">
        <strong>In-person Exchange Safety:</strong> Meet in a public place (library, campus,
        bookstore) and check both books&apos; edition and page condition before confirming swap.{' '}
        <Link href="/policies/safety" className="font-semibold underline">
          Read safety guide
        </Link>
        .
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : proposals.length > 0 ? (
        <div className="space-y-3">
          {proposals.map((prop) => {
            const isTargetOwner = prop.listing?.ownerId === user?.id;
            return (
              <div key={prop.id} className="bookbridge-card space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink-900">
                      Target: {prop.listing?.title ?? prop.listingId} ↔ Offered:{' '}
                      {prop.offeredListing?.title ?? prop.offeredListingId}
                    </p>
                    <p className="mt-1 text-xs text-ink-500">
                      Proposer: {prop.proposer?.name ?? 'Reader'} · Status:{' '}
                      <strong>{prop.status}</strong>
                    </p>
                    {prop.message ? (
                      <p className="mt-2 text-sm text-ink-700">&ldquo;{prop.message}&rdquo;</p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {prop.status === 'PENDING' && isTargetOwner ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void updateStatus(prop.id, 'ACCEPTED')}
                          className="bookbridge-btn-primary py-1.5 text-xs"
                        >
                          Accept Swap
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateStatus(prop.id, 'DECLINED')}
                          className="bookbridge-btn-secondary py-1.5 text-xs text-red-700"
                        >
                          Decline
                        </button>
                      </>
                    ) : null}
                    {prop.status === 'PENDING' && !isTargetOwner ? (
                      <button
                        type="button"
                        onClick={() => void updateStatus(prop.id, 'CANCELLED')}
                        className="bookbridge-btn-secondary py-1.5 text-xs text-red-700"
                      >
                        Cancel Proposal
                      </button>
                    ) : null}
                    {prop.status === 'ACCEPTED' ? (
                      <button
                        type="button"
                        onClick={() => void updateStatus(prop.id, 'COMPLETED')}
                        className="bookbridge-btn-primary py-1.5 text-xs"
                      >
                        Confirm Swap Completed
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No exchange proposals yet"
          description="Browse exchange listings to propose a book swap with another reader."
          action={
            <Link href="/browse?listingType=EXCHANGE" className="bookbridge-btn-primary">
              Browse Exchange Books
            </Link>
          }
        />
      )}
    </DashboardShell>
  );
}
