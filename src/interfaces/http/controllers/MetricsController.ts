import { Request, Response, NextFunction } from 'express';
import { registry } from '../../../infrastructure/metrics/metricsRegistry';

export class MetricsController {
  getMetrics = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.setHeader('content-type', registry.contentType);
      res.send(await registry.metrics());
    } catch (error) {
      next(error);
    }
  };
}
