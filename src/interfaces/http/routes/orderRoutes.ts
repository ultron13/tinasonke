import { Router } from 'express';
import { z } from 'zod';
import { OrderController } from '../controllers/OrderController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const controller = new OrderController();
export const orderRoutes = Router();

orderRoutes.post(
  '/orders',
  authenticate,
  authorize('ADMIN', 'OPS', 'BUYER', 'GOVERNMENT_BUYER'),
  validate(
    z.object({
      buyerId: z.string().optional(),
      demandId: z.string().optional(),
      totalAmount: z.number().nonnegative(),
      idempotencyKey: z.string().optional()
    })
  ),
  controller.createOrder
);
