import React from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { RequestsBoard } from '@/components/requests-board';

export default function DonationsPage() {
  return (
    <DashboardShell
      title="Book Donations"
      subtitle="Review donation requests on books you offer free or track books you requested."
    >
      <RequestsBoard mode="DONATION" />
    </DashboardShell>
  );
}
