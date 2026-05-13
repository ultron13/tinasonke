import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/interfaces/http/app';
import { buyerToken, demand, listing, matchingOptions, opsToken } from '../fixtures';

const app = createApp();

function jsonDemand() {
  const d = demand();
  return {
    ...d,
    deliveryWindowStart: d.deliveryWindowStart.toISOString(),
    deliveryWindowEnd: d.deliveryWindowEnd.toISOString()
  };
}

function jsonListing(overrides = {}) {
  const l = listing(overrides as any);
  return {
    ...l,
    harvestDate: l.harvestDate.toISOString(),
    collectionWindowStart: l.collectionWindowStart.toISOString(),
    collectionWindowEnd: l.collectionWindowEnd.toISOString()
  };
}

describe('API routes', () => {
  it('returns health with correlation id', async () => {
    const res = await request(app).get('/api/v1/health').set('x-correlation-id', 'corr-test');
    expect(res.status).toBe(200);
    expect(res.body.correlationId).toBe('corr-test');
  });

  it('logs in demo user', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'ops@farmconnect.test', password: 'Password123!' });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('rejects invalid validation payload with structured error', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'bad', password: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.correlationId).toBeTruthy();
  });

  it('rejects protected route without authentication', async () => {
    const res = await request(app).post('/api/v1/matching/recommendations').send({});
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects forbidden role', async () => {
    const res = await request(app)
      .post('/api/v1/logistics/shipments/plan')
      .set('authorization', `Bearer ${buyerToken()}`)
      .send({ shipment: {}, carriers: [] });
    expect(res.status).toBe(403);
  });

  it('creates matching recommendations', async () => {
    const res = await request(app)
      .post('/api/v1/matching/recommendations')
      .set('authorization', `Bearer ${opsToken()}`)
      .send({
        demand: jsonDemand(),
        listings: [jsonListing()],
        options: matchingOptions()
      });

    expect(res.status).toBe(200);
    expect(res.body.recommendations).toHaveLength(1);
    expect(res.body.recommendations[0].featureVector).toBeTruthy();
  });

  it('creates aggregation batch', async () => {
    const recommendations = [
      {
        demandId: 'demand-1',
        listingId: 'listing-1',
        score: 0.9,
        expectedDeliveredPricePerKg: 10,
        expectedGrossMarginPerKg: 2,
        shrinkageBufferKg: 10,
        collectionPlanCandidate: {
          collectionPoint: 'Hub',
          collectionWindowStart: new Date().toISOString(),
          collectionWindowEnd: new Date().toISOString()
        },
        aggregationCandidateId: 'agg',
        featureVector: {},
        modelVersion: 'test',
        selected: true
      }
    ];

    const res = await request(app)
      .post('/api/v1/aggregation/batches')
      .set('authorization', `Bearer ${opsToken()}`)
      .send({ demand: jsonDemand(), listings: [jsonListing()], recommendations });

    expect(res.status).toBe(201);
    expect(res.body.batch.fillRate).toBe(1);
  });

  it('plans logistics shipment', async () => {
    const res = await request(app)
      .post('/api/v1/logistics/shipments/plan')
      .set('authorization', `Bearer ${opsToken()}`)
      .send({
        shipment: {
          corridor: 'Limpopo-Gauteng',
          totalKg: 1000,
          pickupPoints: [{ name: 'Farm A', windowStart: '2026-01-01T08:00:00.000Z', windowEnd: '2026-01-01T10:00:00.000Z' }],
          deliveryStops: [{ name: 'Restaurant A', windowStart: '2026-01-01T18:00:00.000Z', windowEnd: '2026-01-01T20:00:00.000Z' }],
          plannedDate: '2026-01-01T00:00:00.000Z',
          coldChainRequired: true
        },
        carriers: [{ id: 'carrier-1', name: 'Cold', capacityKg: 1200, coldChainCapable: true, baseCost: 1000, costPerKm: 8 }]
      });

    expect(res.status).toBe(201);
    expect(res.body.plan.projectedCostPerKg).toBeGreaterThan(0);
  });

  it('creates order idempotently', async () => {
    const first = await request(app)
      .post('/api/v1/orders')
      .set('authorization', `Bearer ${buyerToken()}`)
      .set('idempotency-key', 'order-key-1')
      .send({ totalAmount: 1000 });

    const second = await request(app)
      .post('/api/v1/orders')
      .set('authorization', `Bearer ${buyerToken()}`)
      .set('idempotency-key', 'order-key-1')
      .send({ totalAmount: 1000 });

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.order.id).toBe(first.body.order.id);
  });

  it('processes WhatsApp webhook', async () => {
    const res = await request(app).post('/api/v1/webhooks/whatsapp').send({
      provider: 'test',
      messageId: 'wa-1',
      from: '+27123456789',
      body: 'hello'
    });

    expect(res.status).toBe(202);
    expect(res.body.accepted).toBe(true);
    expect(res.body.replies.length).toBeGreaterThan(0);
  });

  it('serves metrics and openapi docs', async () => {
    const metrics = await request(app).get('/api/v1/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('http_request_duration_seconds');

    const openapi = await request(app).get('/api/v1/openapi.json');
    expect(openapi.status).toBe(200);
    expect(openapi.body.openapi).toBe('3.0.3');
  });

  it('returns not found structured error', async () => {
    const res = await request(app).get('/api/v1/missing-route');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
