import { createHmac } from 'crypto';
import request from 'supertest';
import { createApp } from '../src/app';
import { demand, listings, opsToken, product } from './fixtures';

const app = createApp();

describe('API routes', () => {
  it('exposes health, docs and metrics', async () => {
    await request(app).get('/api/v1/health').expect(200);
    await request(app).get('/api/v1/openapi.json').expect(200);
    await request(app).get('/api/v1/metrics').expect(200);
  });

  it('requires authentication for matching', async () => {
    await request(app).post('/api/v1/matching/recommendations').send({}).expect(401);
  });

  it('validates matching payload and returns recommendations', async () => {
    const response = await request(app)
      .post('/api/v1/matching/recommendations')
      .set('authorization', `Bearer ${opsToken}`)
      .send({ demand, listings, product, corridorSupported: true })
      .expect(200);

    expect(response.body.recommendations.length).toBeGreaterThan(0);
  });

  it('returns validation error on invalid logistics payload', async () => {
    await request(app)
      .post('/api/v1/logistics/shipments/plan')
      .set('authorization', `Bearer ${opsToken}`)
      .send({ request: { quantityKg: -1 }, carriers: [], minimumViableLoadKg: 0 })
      .expect(400);
  });

  it('confirms orders idempotently', async () => {
    const payload = {
      buyerId: 'buyer1',
      idempotencyKey: 'idem-api-1',
      commissionMonth: 1,
      lines: [{ productId: 'tomato', productName: 'Tomatoes', quantityKg: 10, unitPrice: 12 }]
    };

    const first = await request(app).post('/api/v1/orders/confirm').set('authorization', `Bearer ${opsToken}`).send(payload).expect(201);
    const second = await request(app).post('/api/v1/orders/confirm').set('authorization', `Bearer ${opsToken}`).send(payload).expect(201);

    expect(second.body).toEqual(first.body);
  });

  it('verifies WhatsApp webhook signatures', async () => {
    const payload = { providerMessageId: 'wa1', from: '+27123456789', body: 'hello' };
    const signature = createHmac('sha256', 'test-whatsapp-secret').update(JSON.stringify(payload)).digest('hex');

    await request(app).post('/api/v1/whatsapp/webhook').set('x-whatsapp-signature', signature).send(payload).expect(200);
    await request(app).post('/api/v1/whatsapp/webhook').set('x-whatsapp-signature', 'bad').send(payload).expect(401);
  });
});
