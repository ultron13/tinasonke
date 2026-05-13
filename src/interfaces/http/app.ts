import './types';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from '../../infrastructure/config/env';
import { correlationIdMiddleware } from './middleware/correlationId';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler } from './middleware/errorHandler';
import { notFoundHandler } from './middleware/notFound';
import { healthRoutes } from './routes/healthRoutes';
import { authRoutes } from './routes/authRoutes';
import { matchingRoutes } from './routes/matchingRoutes';
import { aggregationRoutes } from './routes/aggregationRoutes';
import { logisticsRoutes } from './routes/logisticsRoutes';
import { orderRoutes } from './routes/orderRoutes';
import { webhookRoutes } from './routes/webhookRoutes';
import { metricsRoutes } from './routes/metricsRoutes';
import { openApiRoutes } from './routes/openApiRoutes';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN }));
  app.use(
    rateLimit({
      windowMs: 60_000,
      limit: env.NODE_ENV === 'test' ? 10_000 : 300,
      standardHeaders: true,
      legacyHeaders: false
    })
  );
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      }
    })
  );
  app.use(correlationIdMiddleware);
  app.use(requestLogger);

  const api = express.Router();
  api.use(healthRoutes);
  api.use(authRoutes);
  api.use(matchingRoutes);
  api.use(aggregationRoutes);
  api.use(logisticsRoutes);
  api.use(orderRoutes);
  api.use(webhookRoutes);
  api.use(metricsRoutes);
  api.use(openApiRoutes);

  app.use('/api/v1', api);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
