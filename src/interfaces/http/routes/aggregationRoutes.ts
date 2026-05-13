import { Router } from 'express';
import { z } from 'zod';
import { AggregationController } from '../controllers/AggregationController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const controller = new AggregationController();
export const aggregationRoutes = Router();

aggregationRoutes.post(
  '/aggregation/batches',
  authenticate,
  authorize('ADMIN', 'OPS'),
  validate(z.object({ demand: z.any(), listings: z.array(z.any()), recommendations: z.array(z.any()) })),
  controller.createBatch
);
