import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { logger } from '../../../infrastructure/logging/logger';
import { env } from '../../../infrastructure/config/env';

export const notFoundHandler: ErrorRequestHandler = (err, req, res, next) => {
  next(err);
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const correlationId = req.correlationId;

  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      code: 'VALIDATION_FAILED',
      correlationId,
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      })),
    });
    return;
  }

  const statusCode = typeof err?.statusCode === 'number' && err.statusCode >= 400 && err.statusCode < 600
    ? err.statusCode
    : 500;

  const safeMessage =
    statusCode >= 500 && env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err?.message || 'Internal server error';

  logger.error(
    {
      err,
      correlationId,
      path: req.path,
      method: req.method,
      statusCode,
    },
    'HTTP request failed',
  );

  res.status(statusCode).json({
    error: safeMessage,
    code: statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED',
    correlationId,
  });
};
