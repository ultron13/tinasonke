import client from 'prom-client';

client.collectDefaultMetrics();

export const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code']
});

export const matchingScoreDistribution = new client.Histogram({
  name: 'matching_score_distribution',
  help: 'Matching recommendation scores',
  buckets: [0, 0.25, 0.5, 0.75, 0.9, 1]
});

export const logisticsSlaRisk = new client.Histogram({
  name: 'logistics_sla_risk',
  help: 'Logistics SLA risk score',
  buckets: [0, 0.25, 0.5, 0.75, 1]
});

export const ledgerPostings = new client.Counter({
  name: 'ledger_postings_total',
  help: 'Ledger postings total'
});

export const ordersCreatedTotal = new client.Counter({
  name: 'orders_created_total',
  help: 'Orders created total'
});

export const ordersFailedTotal = new client.Counter({
  name: 'orders_failed_total',
  help: 'Orders failed total'
});

export const deliveryTimeHours = new client.Histogram({
  name: 'delivery_time_hours',
  help: 'Delivery time in hours'
});

export const spoilageRate = new client.Histogram({
  name: 'spoilage_rate',
  help: 'Spoilage probability'
});

export const alertCounters = new client.Counter({
  name: 'alerts_total',
  help: 'Operational alert counters',
  labelNames: ['type', 'severity']
});

export async function metricsText(): Promise<string> {
  return client.register.metrics();
}

export function metricsContentType(): string {
  return client.register.contentType;
}
