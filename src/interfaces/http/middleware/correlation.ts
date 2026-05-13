import type { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'crypto';

declare global {
  namespace Express {
    interface Request {
      correlationId: string;
    }
  }
}

const CORRELATION_HEADER = 'x-correlation-id';

export function correlationMiddleware(req: Request, res: Response, next: NextFunction): void {
  const incoming = req.header(CORRELATION_HEADER);
  const correlationId = isValidCorrelationId(incoming) ? incoming : randomUUID();

  req.correlationId = correlationId;
  res.setHeader('X-Correlation-Id', correlationId);

  next();
}

function isValidCorrelationId(value: string | undefined): value is string {
  if (!value) return false;
  if (value.length > 128) return false;
  return /^[a-zA-Z0-9._:/@-]+$/.test(value);
}
