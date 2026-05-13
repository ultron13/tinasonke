import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './infrastructure/config/env';
import { correlationMiddleware } from './shared/correlation';
import { errorHandler } from './interfaces/http/middleware/error-handler';
import { metricsMiddleware } from './interfaces/http/middleware/metrics-middleware';
import { createApiRouter } from './interfaces/http/routes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN }));
  app.use(express.json({ limit: '1mb' }));
  app.use(rateLimit({ windowMs: 60_000, limit: 300 }));
  app.use(correlationMiddleware);
  app.use(metricsMiddleware);

  app.use('/api/v1', createApiRouter());

  app.use(errorHandler);
  return app;
}
