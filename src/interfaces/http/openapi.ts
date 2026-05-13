export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'FarmConnect SA API',
    version: '0.1.0'
  },
  paths: {
    '/api/v1/health': { get: { responses: { '200': { description: 'Healthy' } } } },
    '/api/v1/matching/recommendations': { post: { security: [{ bearerAuth: [] }], responses: { '200': { description: 'Ranked recommendations' } } } },
    '/api/v1/aggregation/batches': { post: { security: [{ bearerAuth: [] }], responses: { '201': { description: 'Aggregation batch plan' } } } },
    '/api/v1/logistics/shipments/plan': { post: { security: [{ bearerAuth: [] }], responses: { '201': { description: 'Route plan' } } } },
    '/api/v1/orders/confirm': { post: { security: [{ bearerAuth: [] }], responses: { '201': { description: 'Confirmed order' } } } },
    '/api/v1/whatsapp/webhook': { post: { responses: { '200': { description: 'Processed webhook' } } } },
    '/api/v1/metrics': { get: { responses: { '200': { description: 'Prometheus metrics' } } } }
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  }
};
