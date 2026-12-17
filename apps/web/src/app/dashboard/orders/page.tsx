import React from 'react';
import { DashboardShell } from '@/components/dashboard-shell';
import { RequestsBoard } from '@/components/requests-board';

export default function OrdersPage() {
  return (
    <DashboardShell
      title="Orders & Purchase Requests"
      subtitle="Track incoming buyer orders and your outgoing book purchases."
    >
      <RequestsBoard mode="PURCHASE" />
    </DashboardShell>
  );
}
