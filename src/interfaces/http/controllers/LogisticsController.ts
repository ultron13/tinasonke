import { Request, Response, NextFunction } from 'express';
import { RoutePlanningEngine } from '../../../application/logistics/RoutePlanningEngine';

export class LogisticsController {
  constructor(private readonly planner = new RoutePlanningEngine()) {}

  planShipment = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const input = {
        ...req.body.shipment,
        plannedDate: new Date(req.body.shipment.plannedDate),
        pickupPoints: req.body.shipment.pickupPoints.map((p: any) => ({
          ...p,
          windowStart: new Date(p.windowStart),
          windowEnd: new Date(p.windowEnd)
        })),
        deliveryStops: req.body.shipment.deliveryStops.map((p: any) => ({
          ...p,
          windowStart: new Date(p.windowStart),
          windowEnd: new Date(p.windowEnd)
        }))
      };
      const plan = this.planner.plan(input, req.body.carriers);
      res.status(201).json({ plan, correlationId: req.correlationId });
    } catch (error) {
      next(error);
    }
  };
}
