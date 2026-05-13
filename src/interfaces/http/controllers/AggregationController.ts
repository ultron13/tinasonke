import { Request, Response, NextFunction } from 'express';
import { AggregationPlanner } from '../../../application/aggregation/AggregationPlanner';
import { ProduceListing } from '../../../domain/supply/ProduceListing';
import { newId } from '../../../shared/id';

export class AggregationController {
  constructor(private readonly planner = new AggregationPlanner()) {}

  createBatch = (req: Request, res: Response, next: NextFunction): void => {
    try {
      const body = req.body;
      const demand = {
        ...body.demand,
        deliveryWindowStart: new Date(body.demand.deliveryWindowStart),
        deliveryWindowEnd: new Date(body.demand.deliveryWindowEnd)
      };
      const listings = body.listings.map(
        (listing: any) =>
          new ProduceListing({
            ...listing,
            harvestDate: new Date(listing.harvestDate),
            collectionWindowStart: new Date(listing.collectionWindowStart),
            collectionWindowEnd: new Date(listing.collectionWindowEnd)
          })
      );
      const batch = this.planner.createPlan(demand, listings, body.recommendations, newId());
      for (const allocation of batch.allocations) {
        const listing = listings.find((item) => item.data.id === allocation.listingId);
        listing?.reserve(allocation.quantityKg);
      }
      res.status(201).json({ batch, correlationId: req.correlationId });
    } catch (error) {
      next(error);
    }
  };
}
