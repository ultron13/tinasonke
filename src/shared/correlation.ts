import { randomUUID } from 'crypto';
import type { RequestHandler } from 'express';

export const correlationMiddleware: RequestHandler = (req, res, next) => {
  const correlationId = String(req.header('x-correlation-id') || randomUUID());
  res.setHeader('x-correlation-id', correlationId);
  (req as any).correlationId = correlationId;
  next();
};
