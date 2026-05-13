import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

export function correlationIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header('x-correlation-id');
  req.correlationId = incoming && incoming.trim().length > 0 ? incoming : randomUUID();
  res.setHeader('x-correlation-id', req.correlationId);
  next();
}
