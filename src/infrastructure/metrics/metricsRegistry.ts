import client from 'prom-client';

export const registry = new client.Registry();

client.collectDefaultMetrics({ register: registry });

export const httpRequestDurationSeconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5]
});

export const ordersCreatedTotal = new client.Counter({
  name: 'orders_created_total',
  help: 'Total orders created'
});

export const ordersFailedTotal = new client.Counter({
  name: 'orders_failed_total',
  help: 'Total failed orders'
});

export const deliveryTimeHours = new client.Histogram({
  name: 'delivery_time_hours',
  help: 'Delivery time in hours',
  buckets: [1, 2, 4, 8, 12, 24, 36, 48, 72]
});

export const spoilageRate = new client.Gauge({
  name: 'spoilage_rate',
  help: 'Current observed spoilage rate'
});

export const matchingScoreDistribution = new client.Histogram({
  name: 'matching_score_distribution',
  help: 'Matching score distribution',
  buckets: [0.1, 0.2, 0.4, 0.6, 0.75, 0.9, 1]
});

export const logisticsSlaRisk = new client.Histogram({
  name: 'logistics_sla_risk',
  help: 'Logistics SLA risk score distribution',
  buckets: [0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1]
});

export const ledgerPostingsTotal = new client.Counter({
  name: 'ledger_postings_total',
  help: 'Total ledger postings'
});

export const alertsTotal = new client.Counter({
  name: 'alerts_total',
  help: 'Total operational alerts',
  labelNames: ['type', 'severity']
});

registry.registerMetric(httpRequestDurationSeconds);
registry.registerMetric(ordersCreatedTotal);
registry.registerMetric(ordersFailedTotal);
registry.registerMetric(deliveryTimeHours);
registry.registerMetric(spoilageRate);
registry.registerMetric(matchingScoreDistribution);
registry.registerMetric(logisticsSlaRisk);
registry.registerMetric(ledgerPostingsTotal);
registry.registerMetric(alertsTotal);
