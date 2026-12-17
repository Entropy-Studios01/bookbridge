'use client';

import React, { useState } from 'react';
import { useAuth } from '@/components/auth-provider';
import { DashboardShell } from '@/components/dashboard-shell';
import { ErrorBanner, SuccessBanner } from '@/components/state-banners';
import { bookbridgeApi } from '@/lib/api-client';
import type { PrivateUserProfile } from '@/lib/types';

function ProfileForm({
  user,
  onSaved,
}: {
  user: PrivateUserProfile;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(user.name);
  const [preferredLanguage, setPreferredLanguage] = useState(user.preferredLanguage);
  const [interests, setInterests] = useState(user.interests.join(', '));
  const [city, setCity] = useState(user.city ?? '');
  const [stateName, setStateName] = useState(user.state ?? '');
  const [postalCode, setPostalCode] = useState(user.postalCode ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await bookbridgeApi.updateMyProfile({
        name,
        preferredLanguage,
        interests: interests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        city,
        state: stateName,
        postalCode,
      });
      await onSaved();
      setSuccess('Profile preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bookbridge-card max-w-2xl space-y-4 p-6">
      {error ? <ErrorBanner message={error} /> : null}
      {success ? <SuccessBanner message={success} /> : null}

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-700">Full Name</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="bookbridge-input"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">
            Preferred Language
          </label>
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
            className="bookbridge-input"
          >
            <option value="en">English</option>
            <option value="hi">Hindi</option>
            <option value="mr">Marathi</option>
            <option value="ta">Tamil</option>
            <option value="te">Telugu</option>
            <option value="bn">Bengali</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">
            Postal Code (private)
          </label>
          <input
            type="text"
            value={postalCode}
            onChange={(e) => setPostalCode(e.target.value)}
            className="bookbridge-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">City</label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="bookbridge-input"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-ink-700">State</label>
          <input
            type="text"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="bookbridge-input"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-ink-700">
          Reading Interests (comma-separated)
        </label>
        <input
          type="text"
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
          placeholder="Engineering, UPSC, Fiction"
          className="bookbridge-input"
        />
      </div>

      <button type="submit" disabled={saving} className="bookbridge-btn-primary">
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}

export default function ProfileSettingsPage() {
  const { user, refreshProfile } = useAuth();

  return (
    <DashboardShell
      title="Profile & Settings"
      subtitle="Your email, phone, and postal code stay private and are never displayed publicly."
    >
      {user ? <ProfileForm key={user.id} user={user} onSaved={refreshProfile} /> : null}
    </DashboardShell>
  );
}
