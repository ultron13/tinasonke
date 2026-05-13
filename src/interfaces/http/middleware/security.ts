import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cors from 'cors';
import { env } from '../../../infrastructure/config/env';

const isProduction = env.NODE_ENV === 'production';

export const securityHeaders = helmet({
  contentSecurityPolicy: isProduction
    ? {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'", "'unsafe-inline'"],
          'style-src': ["'self'", "'unsafe-inline'"],
          'img-src': ["'self'", 'data:', 'https:'],
          'connect-src': ["'self'"],
          'frame-ancestors': ["'none'"],
        },
      }
    : false,
  crossOriginEmbedderPolicy: false,
});

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (!origin) {
      callback(null, true);
      return;
    }

    if (env.CORS_ORIGINS.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(new Error('CORS origin denied'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'X-Correlation-Id', 'Idempotency-Key'],
  exposedHeaders: ['X-Correlation-Id'],
  maxAge: 600,
});

export const apiRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: isProduction ? 300 : 3000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many requests',
    code: 'RATE_LIMITED',
  },
});

export const webhookRateLimiter = rateLimit({
  windowMs: 60_000,
  limit: isProduction ? 600 : 6000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    error: 'Too many webhook requests',
    code: 'WEBHOOK_RATE_LIMITED',
  },
});

export function preventParameterPollution(req: Request, _res: Response, next: NextFunction): void {
  for (const [key, value] of Object.entries(req.query)) {
    if (Array.isArray(value)) {
      req.query[key] = value[value.length - 1];
    }
  }

  next();
}
