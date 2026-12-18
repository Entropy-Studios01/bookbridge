'use client';

import React, { useEffect, useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { EmptyState, ErrorBanner, LoadingSpinner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { CollegeItem, StudentVerificationItem } from '@/lib/types';

export default function StudentVerificationPage() {
  const { user } = useAuth();
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [verifications, setVerifications] = useState<StudentVerificationItem[]>([]);
  const [collegeId, setCollegeId] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([bookbridgeApi.getColleges(), bookbridgeApi.getMyStudentVerifications()])
      .then(([colRes, verRes]) => {
        if (!active) return;
        setColleges(colRes.items);
        setVerifications(verRes);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load verification status');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    try {
      const formData = new FormData();
      if (collegeId) formData.append('collegeId', collegeId);
      if (studentEmail.trim()) formData.append('studentEmail', studentEmail.trim());
      if (enrollmentNumber.trim()) formData.append('enrollmentNumber', enrollmentNumber.trim());
      if (file) formData.append('file', file);

      const created = await bookbridgeApi.submitStudentVerification(formData);
      setVerifications((prev) => [created, ...prev]);
      setStudentEmail('');
      setEnrollmentNumber('');
      setFile(null);
      setSuccess('Student verification submitted for moderator review.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      title="Student & Campus Verification"
      subtitle="Verify your college or university status to build campus trust."
    >
      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      <form onSubmit={handleSubmit} className="bookbridge-card max-w-2xl space-y-4 p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink-900">
          <GraduationCap className="h-5 w-5 text-brand-600" />
          <span>Submit Verification Proof</span>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">
            College / University
          </label>
          <select
            value={collegeId}
            onChange={(e) => setCollegeId(e.target.value)}
            className="bookbridge-input"
          >
            <option value="">Select college (optional)</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.city})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">
              College Email (.edu / .ac.in)
            </label>
            <input
              type="email"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              placeholder="name@college.ac.in"
              className="bookbridge-input"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-700">
              Enrollment / Roll Number
            </label>
            <input
              type="text"
              value={enrollmentNumber}
              onChange={(e) => setEnrollmentNumber(e.target.value)}
              placeholder="e.g. 2026CSE041"
              className="bookbridge-input"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">
            Student ID Card Photo (JPEG/PNG/WebP, max 5MB)
          </label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-ink-700"
          />
        </div>

        <button type="submit" disabled={submitting} className="bookbridge-btn-primary">
          {submitting ? 'Submitting...' : 'Submit Verification'}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="font-serif text-xl font-semibold text-ink-900">Your Submissions</h2>
        {loading ? (
          <LoadingSpinner />
        ) : verifications.length > 0 ? (
          <div className="space-y-3">
            {verifications.map((item) => (
              <div key={item.id} className="bookbridge-card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <div className="text-sm font-semibold text-ink-900">
                    {item.college?.name ?? item.studentEmail ?? item.enrollmentNumber ?? 'Student Verification'}
                  </div>
                  <div className="text-xs text-ink-500">
                    Submitted {new Date(item.createdAt).toLocaleDateString('en-IN')}
                    {item.reviewNote ? ` · Note: ${item.reviewNote}` : ''}
                  </div>
                </div>
                <span className="rounded-full bg-paper-100 px-3 py-1 text-xs font-semibold text-ink-800">
                  {item.status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            variant="verification"
            title="No verification submitted yet"
            description="Submit your college email, enrollment number, or student ID card above."
          />
        )}
      </section>
    </DashboardShell>
  );
}
