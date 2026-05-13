import { NextFunction, Request, Response } from 'express';
import { AppError } from '../../../shared/errors';
import { env } from '../../../infrastructure/config/env';
import { logger } from '../../../infrastructure/logging/logger';

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const appError =
    err instanceof AppError
      ? err
      : new AppError('INTERNAL_SERVER_ERROR', 'Internal server error', 500, env.NODE_ENV === 'development' ? String(err) : undefined);

  logger.error(appError.message, {
    correlationId: req.correlationId,
    userId: req.user?.id,
    organizationId: req.user?.organizationId,
    route: `${req.method} ${req.originalUrl}`,
    statusCode: appError.statusCode,
    details: appError.details,
    stack: env.NODE_ENV === 'development' ? (err as Error)?.stack : undefined
  });

  res.status(appError.statusCode).json({
    error: {
      code: appError.code,
      message: appError.message,
      details: appError.details ?? []
    },
    correlationId: req.correlationId
  });
}
