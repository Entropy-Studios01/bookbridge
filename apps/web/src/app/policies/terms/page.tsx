import React from 'react';

export default function TermsPolicyPage() {
  return (
    <div className="bookbridge-container max-w-3xl space-y-6 py-12">
      <h1 className="font-serif text-3xl font-bold text-ink-900">
        Terms &amp; Community Guidelines
      </h1>
      <div className="bookbridge-card space-y-4 p-6 text-sm leading-relaxed text-ink-700">
        <ul className="list-disc space-y-2 pl-5">
          <li>Only list genuine books you own and describe their condition honestly.</li>
          <li>Pirated, photocopied, or prohibited material is strictly disallowed and removable.</li>
          <li>Donation listings must remain free and must never be converted into paid offers.</li>
          <li>Use the Report button on any suspicious listing, message, or user behavior.</li>
        </ul>
      </div>
    </div>
  );
}
