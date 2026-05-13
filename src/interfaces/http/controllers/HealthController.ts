import { Request, Response } from 'express';

export class HealthController {
  getHealth(req: Request, res: Response): void {
    res.json({
      status: 'ok',
      service: 'farmconnect-sa-api',
      timestamp: new Date().toISOString(),
      correlationId: req.correlationId
    });
  }
}
