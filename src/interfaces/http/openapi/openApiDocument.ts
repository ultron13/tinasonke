export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'FarmConnect SA API',
    version: '0.1.0'
  },
  paths: {
    '/api/v1/health': {
      get: {
        summary: 'Health check',
        responses: { '200': { description: 'Healthy' } }
      }
    },
    '/api/v1/auth/login': {
      post: {
        summary: 'Login',
        responses: { '200': { description: 'JWT token' }, '401': { description: 'Unauthorized' } }
      }
    },
    '/api/v1/matching/recommendations': {
      post: {
        summary: 'Create matching recommendations',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Ranked recommendations' }, '400': { description: 'Validation error' } }
      }
    },
    '/api/v1/aggregation/batches': {
      post: {
        summary: 'Create aggregation batch',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Aggregation batch plan' } }
      }
    },
    '/api/v1/logistics/shipments/plan': {
      post: {
        summary: 'Plan shipment',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Shipment route plan' } }
      }
    },
    '/api/v1/orders': {
      post: {
        summary: 'Create confirmed order idempotently',
        security: [{ bearerAuth: [] }],
        responses: { '201': { description: 'Order' } }
      }
    },
    '/api/v1/webhooks/whatsapp': {
      post: {
        summary: 'WhatsApp inbound webhook',
        responses: { '202': { description: 'Accepted' }, '401': { description: 'Invalid signature' } }
      }
    },
    '/api/v1/metrics': {
      get: {
        summary: 'Prometheus metrics',
        responses: { '200': { description: 'Metrics' } }
      }
    }
  },
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    }
  }
};
