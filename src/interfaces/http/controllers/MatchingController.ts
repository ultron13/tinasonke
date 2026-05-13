import { Request, Response, NextFunction } from 'express';
import { MatchingEngine } from '../../../application/matching/MatchingEngine';
import { ProduceListing } from '../../../domain/supply/ProduceListing';
import { tomatoProduct } from '../../../domain/catalog/Product';

export class MatchingController {
  constructor(private readonly engine = new MatchingEngine()) {}

  createRecommendations = (req: Request, res: Response, next: NextFunction): void => {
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
      const recommendations = this.engine.recommend(demand, listings, tomatoProduct, body.options);
      res.json({ recommendations, correlationId: req.correlationId });
    } catch (error) {
      next(error);
    }
  };
}
