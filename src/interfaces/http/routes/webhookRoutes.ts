import { Router } from 'express';
import { z } from 'zod';
import { WebhookController } from '../controllers/WebhookController';
import { validate } from '../middleware/validate';

const controller = new WebhookController();
export const webhookRoutes = Router();

webhookRoutes.post(
  '/webhooks/whatsapp',
  validate(
    z.object({
      provider: z.string().optional(),
      messageId: z.string(),
      from: z.string(),
      body: z.string(),
      timestamp: z.string().optional()
    })
  ),
  controller.whatsapp
);

webhookRoutes.post('/webhooks/payment', controller.payment);
