import { Request, Response, NextFunction } from 'express';
import { logger } from '../../../infrastructure/logging/logger';
import { httpRequestDurationSeconds } from '../../../infrastructure/metrics/metricsRegistry';

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1_000_000;
    const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : req.path;
    httpRequestDurationSeconds.observe(
      { method: req.method, route, status_code: String(res.statusCode) },
      durationMs / 1000
    );
    logger.info('http_request', {
      correlationId: req.correlationId,
      userId: req.user?.id,
      organizationId: req.user?.organizationId,
      route: `${req.method} ${req.originalUrl}`,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2))
    });
  });

  next();
}
