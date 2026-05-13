import { Router } from 'express';
import { z } from 'zod';
import { LogisticsController } from '../controllers/LogisticsController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const controller = new LogisticsController();
export const logisticsRoutes = Router();

logisticsRoutes.post(
  '/logistics/shipments/plan',
  authenticate,
  authorize('ADMIN', 'OPS'),
  validate(
    z.object({
      shipment: z.object({
        orderId: z.string().optional(),
        corridor: z.string(),
        totalKg: z.number().positive(),
        pickupPoints: z.array(z.object({ name: z.string(), windowStart: z.string().datetime(), windowEnd: z.string().datetime() })),
        deliveryStops: z.array(z.object({ name: z.string(), windowStart: z.string().datetime(), windowEnd: z.string().datetime(), distanceKm: z.number().optional() })),
        plannedDate: z.string().datetime(),
        coldChainRequired: z.boolean()
      }),
      carriers: z.array(
        z.object({
          id: z.string(),
          name: z.string(),
          capacityKg: z.number().positive(),
          coldChainCapable: z.boolean(),
          baseCost: z.number().min(0),
          costPerKm: z.number().min(0)
        })
      )
    })
  ),
  controller.planShipment
);
