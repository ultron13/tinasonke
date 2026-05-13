import { useCallback } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { MetricCard } from '@/components/MetricCard';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useAppState } from '@/state/app-state';

export function DashboardPage() {
  const { api } = useAppState();

  const loadSummary = useCallback(() => api.getDashboardSummary(), [api]);
  const { data, error, loading, run } = useAsyncResource(loadSummary);

  if (loading && !data) {
    return <LoadingState label="Loading dashboard" />;
  }

  if (error && !data) {
    return <ErrorState message={error} onRetry={() => void run()} />;
  }

  if (!data) {
    return null;
  }

  return (
    <section aria-labelledby="dashboard-title">
      <div className="page-header">
        <div>
          <p className="eyebrow">Control tower</p>
          <h2 id="dashboard-title">Operational dashboard</h2>
        </div>
        <button type="button" className="button button-secondary" onClick={() => void run()}>
          Refresh
        </button>
      </div>

      {error ? (
        <div className="inline-error" role="alert">
          Last refresh failed: {error}
        </div>
      ) : null}

      <div className="metrics-grid">
        <MetricCard label="Active orders" value={data.activeOrders} />
        <MetricCard label="Open demand lines" value={data.openDemandLines} />
        <MetricCard
          label="Active listing volume"
          value={`${data.activeListingsKg.toLocaleString()} kg`}
        />
        <MetricCard
          label="At-risk shipments"
          value={data.shipmentsAtRisk}
          tone={data.shipmentsAtRisk > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          label="Payout SLA breaches"
          value={data.payoutSlaBreaches}
          tone={data.payoutSlaBreaches > 0 ? 'danger' : 'success'}
        />
        <MetricCard
          label="Month-to-date corridor volume"
          value={`${data.corridorVolumeKgMonthToDate.toLocaleString()} kg`}
          hint="Breakeven target: 54,400 kg/month"
        />
        <MetricCard
          label="Gross margin"
          value={`R ${data.grossMarginPerKg.toFixed(2)} / kg`}
          tone={data.grossMarginPerKg > 0 ? 'success' : 'danger'}
        />
      </div>
    </section>
  );
}
