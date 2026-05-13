import { Router } from 'express';
import { z } from 'zod';
import { MatchingController } from '../controllers/MatchingController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const dateString = z.string().datetime();

const demandSchema = z.object({
  id: z.string(),
  buyerId: z.string(),
  productId: z.string(),
  productName: z.string(),
  quantityKg: z.number().positive(),
  acceptedGrades: z.array(z.string()).min(1),
  maxDeliveredPricePerKg: z.number().positive(),
  deliveryWindowStart: dateString,
  deliveryWindowEnd: dateString,
  destination: z.string(),
  allowsSubstitution: z.boolean(),
  buyerReliabilityScore: z.number().min(0).max(1)
});

const listingSchema = z.object({
  id: z.string(),
  sellerId: z.string(),
  productId: z.string(),
  productName: z.string(),
  grade: z.string(),
  quantityKg: z.number().positive(),
  reservedQuantityKg: z.number().min(0),
  farmGatePricePerKg: z.number().positive(),
  harvestDate: dateString,
  collectionWindowStart: dateString,
  collectionWindowEnd: dateString,
  collectionPoint: z.string(),
  status: z.string(),
  supplierComplianceStatus: z.string(),
  supplierReliabilityScore: z.number().min(0).max(1),
  smallholderImpactScore: z.number().min(0).max(1)
});

const controller = new MatchingController();
export const matchingRoutes = Router();

matchingRoutes.post(
  '/matching/recommendations',
  authenticate,
  authorize('ADMIN', 'OPS', 'BUYER', 'GOVERNMENT_BUYER'),
  validate(
    z.object({
      demand: demandSchema,
      listings: z.array(listingSchema),
      options: z.object({
        corridorSupported: z.boolean(),
        coldChainAvailable: z.boolean(),
        estimatedLogisticsCostPerKg: z.number().min(0),
        platformTargetMarginPerKg: z.number().positive(),
        maxSpoilageProbability: z.number().min(0).max(1),
        estimatedTransitHours: z.number().positive()
      })
    })
  ),
  controller.createRecommendations
);
