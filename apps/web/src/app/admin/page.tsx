'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { EmptyState, ErrorBanner, LoadingSpinner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { PlatformAnalytics, ReportStatus, StudentVerificationItem } from '@/lib/types';

export default function AdminDashboardPage() {
  const { user, isLoading } = useAuth();
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [verifications, setVerifications] = useState<StudentVerificationItem[]>([]);
  const [reports, setReports] = useState<
    Array<{
      id: string;
      targetType: string;
      targetId: string;
      reason: string;
      details: string | null;
      status: ReportStatus;
      createdAt: string;
      reporter: { id: string; name: string; email: string };
    }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: string;
      action: string;
      targetType: string;
      targetId: string;
      notes: string | null;
      createdAt: string;
      admin: { id: string; name: string; role: string };
    }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const isAdmin =
    Boolean(user?.roles.includes('ADMIN')) || Boolean(user?.roles.includes('SUPER_ADMIN'));

  const load = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [an, ver, rep, logs] = await Promise.all([
        bookbridgeApi.adminAnalytics(),
        bookbridgeApi.adminPendingVerifications(),
        bookbridgeApi.adminReports(),
        bookbridgeApi.adminAuditLogs(),
      ]);
      setAnalytics(an);
      setVerifications(ver);
      setReports(rep);
      setAuditLogs(logs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin metrics');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    let active = true;
    if (!isAdmin) {
      Promise.resolve().then(() => {
        if (active) setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    Promise.all([
      bookbridgeApi.adminAnalytics(),
      bookbridgeApi.adminPendingVerifications(),
      bookbridgeApi.adminReports(),
      bookbridgeApi.adminAuditLogs(),
    ])
      .then(([an, ver, rep, logs]) => {
        if (!active) return;
        setAnalytics(an);
        setVerifications(ver);
        setReports(rep);
        setAuditLogs(logs);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load admin metrics');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isAdmin]);

  const moderateReport = async (id: string, status: ReportStatus) => {
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.adminModerateReport(id, { status });
      setSuccess(`Report marked ${status} and recorded in audit log.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Moderation failed');
    }
  };

  const reviewVerification = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.adminReviewVerification(id, { status });
      setSuccess(`Student verification marked ${status}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification review failed');
    }
  };

  if (isLoading) {
    return (
      <div className="bookbridge-container py-12">
        <LoadingSpinner />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="bookbridge-container max-w-2xl py-12">
        <EmptyState
          title="Admin role required"
          description="Only authorized BOOKBRIDGE administrators can access analytics, student verification, and moderation queues."
        />
      </div>
    );
  }

  return (
    <div className="bookbridge-container space-y-8 py-10">
      <div className="flex items-center gap-3 border-b border-paper-200 pb-4">
        <Shield className="h-7 w-7 text-amberwarm-600" />
        <div>
          <h1 className="font-serif text-3xl font-bold text-ink-900">
            Admin, Analytics &amp; Moderation Dashboard
          </h1>
          <p className="text-sm text-ink-500">
            Real PostgreSQL analytics, campus verifications, and immutable moderation audit logs.
          </p>
        </div>
      </div>

      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      {loading ? (
        <LoadingSpinner />
      ) : (
        <>
          {analytics ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="bookbridge-card p-5">
                <div className="text-2xl font-bold text-ink-900">{analytics.users.totalActive}</div>
                <div className="text-xs text-ink-500">
                  Active Users ({analytics.users.studentVerified} student verified)
                </div>
              </div>
              <div className="bookbridge-card p-5">
                <div className="text-2xl font-bold text-ink-900">
                  {analytics.listings.totalAvailable}
                </div>
                <div className="text-xs text-ink-500">
                  Available Listings ({analytics.colleges.totalColleges} colleges)
                </div>
              </div>
              <div className="bookbridge-card p-5">
                <div className="text-2xl font-bold text-amberwarm-600">
                  {analytics.moderation.openReports}
                </div>
                <div className="text-xs text-ink-500">Open Reports</div>
              </div>
              <div className="bookbridge-card p-5">
                <div className="text-2xl font-bold text-ink-900">
                  {analytics.orders.total} (₹{analytics.orders.capturedRevenueInr})
                </div>
                <div className="text-xs text-ink-500">Orders &amp; Captured Volume</div>
              </div>
            </div>
          ) : null}

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-ink-900">
              Pending Student Verifications
            </h2>
            {verifications.length > 0 ? (
              <div className="space-y-3">
                {verifications.map((ver) => (
                  <div
                    key={ver.id}
                    className="bookbridge-card flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink-900">
                        {ver.user?.profile?.name ?? ver.user?.email ?? ver.userId}
                      </div>
                      <p className="text-xs text-ink-500">
                        {ver.college?.name ?? 'College unspecified'} · Email:{' '}
                        {ver.studentEmail ?? '—'} · Enrollment: {ver.enrollmentNumber ?? '—'}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void reviewVerification(ver.id, 'APPROVED')}
                        className="bookbridge-btn-primary py-1.5 text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void reviewVerification(ver.id, 'REJECTED')}
                        className="bookbridge-btn-secondary py-1.5 text-xs text-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No pending student verifications"
                description="Submitted student IDs and college emails awaiting review appear here."
              />
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-ink-900">Reports Queue</h2>
            {reports.length > 0 ? (
              <div className="space-y-3">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="bookbridge-card flex flex-wrap items-center justify-between gap-4 p-5"
                  >
                    <div>
                      <div className="text-sm font-semibold text-ink-900">
                        [{rep.targetType}] {rep.reason}
                      </div>
                      <p className="text-xs text-ink-500">
                        Reported by {rep.reporter.name} · Status: <strong>{rep.status}</strong>
                      </p>
                      {rep.details ? (
                        <p className="mt-1 text-xs text-ink-700">{rep.details}</p>
                      ) : null}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => void moderateReport(rep.id, 'RESOLVED')}
                        className="bookbridge-btn-primary py-1.5 text-xs"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => void moderateReport(rep.id, 'DISMISSED')}
                        className="bookbridge-btn-secondary py-1.5 text-xs"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No reports in queue"
                description="Submitted reports on listings, users, or disputes will appear here."
              />
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-xl font-semibold text-ink-900">Admin Audit Logs</h2>
            {auditLogs.length > 0 ? (
              <div className="bookbridge-card divide-y divide-paper-200">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 p-4 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-ink-900">{log.action}</span> on{' '}
                      <span>{log.targetType}</span> · by {log.admin.name}
                    </div>
                    <span className="text-ink-500">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No audit entries yet"
                description="Moderation actions are logged here automatically."
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
