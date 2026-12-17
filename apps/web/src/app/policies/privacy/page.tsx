import React from 'react';

export default function PrivacyPolicyPage() {
  return (
    <div className="bookbridge-container max-w-3xl space-y-6 py-12">
      <h1 className="font-serif text-3xl font-bold text-ink-900">Privacy Policy</h1>
      <div className="bookbridge-card space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <p>
          BOOKBRIDGE protects user privacy by design. Your email address, phone number, and postal
          code are never exposed on public listings or public seller profiles.
        </p>
        <p>
          In-app chat connects conversation participants without revealing personal phone numbers.
          Passwords are stored exclusively using salted bcrypt hashes, and refresh tokens are
          cryptographically hashed and rotated.
        </p>
      </div>
    </div>
  );
}
