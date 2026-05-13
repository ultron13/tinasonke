import { createHmac, timingSafeEqual } from 'crypto';
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { z } from 'zod';
import { AggregationService } from '../../application/aggregation/aggregation-service';
import { LogisticsEngine } from '../../application/logistics/logistics-engine';
import { MatchingEngine } from '../../application/matching/matching-engine';
import { OrderService } from '../../application/orders/order-service';
import { WhatsAppStateMachine, type WhatsAppSession } from '../../application/whatsapp/whatsapp-state-machine';
import { env } from '../../infrastructure/config/env';
import { metricsContentType, metricsText } from '../../infrastructure/metrics/metrics';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors';
import { authenticate, requireRoles } from './middleware/auth';
import { validate } from './middleware/validate';
import { openApiDocument } from './openapi';

const matchingEngine = new MatchingEngine();
const aggregationService = new AggregationService();
const logisticsEngine = new LogisticsEngine();
const orderService = new OrderService();
const whatsappMachine = new WhatsAppStateMachine(env.WHATSAPP_SESSION_TTL_SECONDS);
const whatsappSessions = new Map<string, WhatsAppSession>();

const demandSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  quantityKg: z.number().positive(),
  acceptedGrades: z.array(z.string()).min(1),
  maxDeliveredPricePerKg: z.number().positive(),
  deliveryWindowStart: z.string().datetime(),
  deliveryWindowEnd: z.string().datetime(),
  allowsSubstitution: z.boolean(),
  buyerReliabilityScore: z.number().min(0).max(1)
});

const listingSchema = z.object({
  id: z.string().min(1),
  productId: z.string().min(1),
  status: z.string(),
  sellerComplianceStatus: z.string(),
  grade: z.string(),
  quantityKg: z.number().positive(),
  reservedQuantityKg: z.number().min(0),
  farmGatePricePerKg: z.number().positive(),
  harvestDate: z.string().datetime(),
  collectionWindowStart: z.string().datetime(),
  collectionWindowEnd: z.string().datetime(),
  distanceKm: z.number().min(0),
  supplierReliabilityScore: z.number().min(0).max(1),
  coldChainAvailable: z.boolean(),
  estimatedTransitHours: z.number().positive(),
  bbbeeImpactScore: z.number().min(0).max(1)
});

const productSchema = z.object({
  maxTransitHours: z.number().positive(),
  idealTransitHours: z.number().positive(),
  baseSpoilageRatePerHour: z.number().min(0),
  unrefrigeratedPenalty: z.number().min(0)
});

function verifyWhatsappSignature(rawBody: unknown, signature?: string): boolean {
  if (!signature) return false;
  const payload = JSON.stringify(rawBody);
  const expected = createHmac('sha256', env.WHATSAPP_WEBHOOK_SECRET).update(payload).digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => res.json({ status: 'ok' }));

  router.get('/openapi.json', (_req, res) => res.json(openApiDocument));
  router.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

  router.get('/metrics', async (_req, res, next) => {
    try {
      res.setHeader('content-type', metricsContentType());
      res.send(await metricsText());
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/matching/recommendations',
    authenticate,
    requireRoles('ADMIN', 'OPS'),
    validate(z.object({
      body: z.object({
        demand: demandSchema,
        listings: z.array(listingSchema),
        product: productSchema,
        corridorSupported: z.boolean().default(true)
      })
    })),
    (req, res, next) => {
      try {
        const result = matchingEngine.recommend(req.body.demand, req.body.listings, req.body.product, req.body.corridorSupported);
        res.json({ recommendations: result, persistedDecisionCount: result.length });
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/aggregation/batches',
    authenticate,
    requireRoles('ADMIN', 'OPS'),
    validate(z.object({
      body: z.object({
        demandId: z.string().min(1),
        targetQuantityKg: z.number().positive(),
        listings: z.array(listingSchema),
        recommendations: z.array(z.any()),
        maxSuppliers: z.number().int().positive().max(5).default(5)
      })
    })),
    (req, res, next) => {
      try {
        const plan = aggregationService.createBatchPlan(
          req.body.demandId,
          req.body.targetQuantityKg,
          req.body.listings,
          req.body.recommendations,
          req.body.maxSuppliers
        );
        res.status(201).json(plan);
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/logistics/shipments/plan',
    authenticate,
    requireRoles('ADMIN', 'OPS'),
    validate(z.object({
      body: z.object({
        request: z.object({
          orderId: z.string().min(1),
          corridor: z.string().min(1),
          plannedDate: z.string().min(1),
          quantityKg: z.number().positive(),
          collectionWindowStart: z.string().datetime(),
          deliveryWindowEnd: z.string().datetime(),
          distanceKm: z.number().min(0),
          coldChainRequired: z.boolean()
        }),
        carriers: z.array(z.object({
          id: z.string().min(1),
          name: z.string().min(1),
          capacityKg: z.number().positive(),
          coldChainCapable: z.boolean(),
          costPerKm: z.number().positive()
        })).min(1),
        minimumViableLoadKg: z.number().positive()
      })
    })),
    (req, res, next) => {
      try {
        res.status(201).json(logisticsEngine.planShipment(req.body.request, req.body.carriers, req.body.minimumViableLoadKg));
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/orders/confirm',
    authenticate,
    requireRoles('ADMIN', 'OPS', 'BUYER'),
    validate(z.object({
      body: z.object({
        buyerId: z.string().min(1),
        lines: z.array(z.object({
          productId: z.string().min(1),
          productName: z.string().min(1),
          quantityKg: z.number().positive(),
          unitPrice: z.number().positive()
        })).min(1),
        idempotencyKey: z.string().min(8),
        commissionMonth: z.number().int().positive()
      })
    })),
    (req, res, next) => {
      try {
        res.status(201).json(orderService.confirmOrder(req.body));
      } catch (error) {
        next(error);
      }
    }
  );

  router.post(
    '/whatsapp/webhook',
    validate(z.object({
      headers: z.object({ 'x-whatsapp-signature': z.string().optional() }).passthrough(),
      body: z.object({
        providerMessageId: z.string().min(1),
        from: z.string().min(5),
        body: z.string().default('')
      })
    })),
    (req, res, next) => {
      try {
        if (!verifyWhatsappSignature(req.body, req.header('x-whatsapp-signature') ?? undefined)) {
          throw new UnauthorizedError('Invalid WhatsApp webhook signature');
        }

        const previous = whatsappSessions.get(req.body.from);
        const response = whatsappMachine.process(previous, req.body);
        whatsappSessions.set(req.body.from, response.session);
        res.json({ outboundText: response.outboundText, integrationEventType: response.integrationEventType });
      } catch (error) {
        next(error);
      }
    }
  );

  router.use((_req, _res, next) => next(new ForbiddenError('Route not found')));

  return router;
}
