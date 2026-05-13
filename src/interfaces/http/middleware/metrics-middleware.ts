import type { RequestHandler } from 'express';
import { httpRequestDuration } from '../../../infrastructure/metrics/metrics';

export const metricsMiddleware: RequestHandler = (req, res, next) => {
  const end = httpRequestDuration.startTimer();
  res.on('finish', () => {
    end({
      method: req.method,
      route: req.route?.path ?? req.path,
      status_code: String(res.statusCode)
    });
  });
  next();
};
