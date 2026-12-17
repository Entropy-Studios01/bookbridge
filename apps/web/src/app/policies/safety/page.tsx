import React from 'react';

export default function SafetyPolicyPage() {
  return (
    <div className="bookbridge-container max-w-3xl space-y-6 py-12">
      <h1 className="font-serif text-3xl font-bold text-ink-900">
        In-Person Exchange &amp; Pickup Safety Guide
      </h1>
      <div className="bookbridge-card space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <ul className="list-disc space-y-2 pl-5">
          <li>Meet in well-lit public places such as college campuses, libraries, or metro stations.</li>
          <li>Inspect the book&apos;s edition, ISBN, and page condition before completing pickup.</li>
          <li>Keep communication inside BOOKBRIDGE chat so moderation records exist if needed.</li>
          <li>Never share OTPs, bank credentials, or unverified advance transfers.</li>
        </ul>
      </div>
    </div>
  );
}
