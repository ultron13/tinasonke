import { BuyerDemand } from '../../domain/demand/BuyerDemand';
import { ProduceListing } from '../../domain/supply/ProduceListing';
import { ConflictError } from '../../shared/errors';
import { MatchRecommendation } from '../matching/MatchingEngine';

export interface AggregationBatchPlan {
  id: string;
  demandId: string;
  productId: string;
  totalQuantityKg: number;
  supplierCount: number;
  fillRate: number;
  allocations: Array<{
    listingId: string;
    sellerId: string;
    quantityKg: number;
    farmGatePricePerKg: number;
    deliveredPricePerKg: number;
  }>;
  trace: Record<string, unknown>;
}

export class AggregationPlanner {
  constructor(private readonly maxSupplierCount = 5) {}

  createPlan(
    demand: BuyerDemand,
    listings: ProduceListing[],
    recommendations: MatchRecommendation[],
    batchId: string
  ): AggregationBatchPlan {
    const ranked = recommendations
      .slice()
      .sort((a, b) => b.score - a.score)
      .map((r) => ({
        recommendation: r,
        listing: listings.find((l) => l.data.id === r.listingId)
      }))
      .filter((item): item is { recommendation: MatchRecommendation; listing: ProduceListing } => Boolean(item.listing));

    const single = ranked.find((item) => item.listing.availableQuantityKg >= demand.quantityKg);
    if (single) {
      const data = single.listing.data;
      return {
        id: batchId,
        demandId: demand.id,
        productId: demand.productId,
        totalQuantityKg: demand.quantityKg,
        supplierCount: 1,
        fillRate: 1,
        allocations: [
          {
            listingId: data.id,
            sellerId: data.sellerId,
            quantityKg: demand.quantityKg,
            farmGatePricePerKg: data.farmGatePricePerKg,
            deliveredPricePerKg: single.recommendation.expectedDeliveredPricePerKg
          }
        ],
        trace: { strategy: 'single-listing', selectedListingId: data.id }
      };
    }

    let remaining = demand.quantityKg;
    const allocations: AggregationBatchPlan['allocations'] = [];

    for (const item of ranked) {
      if (allocations.length >= this.maxSupplierCount || remaining <= 0) break;
      const data = item.listing.data;
      if (!demand.allowsSubstitution && !demand.acceptedGrades.includes(data.grade)) continue;

      const quantityKg = Math.min(item.listing.availableQuantityKg, remaining);
      if (quantityKg <= 0) continue;

      allocations.push({
        listingId: data.id,
        sellerId: data.sellerId,
        quantityKg,
        farmGatePricePerKg: data.farmGatePricePerKg,
        deliveredPricePerKg: item.recommendation.expectedDeliveredPricePerKg
      });
      remaining -= quantityKg;
    }

    const totalQuantityKg = Number(allocations.reduce((sum, allocation) => sum + allocation.quantityKg, 0).toFixed(2));
    const fillRate = Number((totalQuantityKg / demand.quantityKg).toFixed(4));

    if (fillRate < 1) {
      throw new ConflictError('Unable to create aggregation batch with 100% fill rate', {
        requestedKg: demand.quantityKg,
        plannedKg: totalQuantityKg
      });
    }

    return {
      id: batchId,
      demandId: demand.id,
      productId: demand.productId,
      totalQuantityKg,
      supplierCount: allocations.length,
      fillRate,
      allocations,
      trace: {
        strategy: 'greedy-ranked',
        maxSupplierCount: this.maxSupplierCount,
        supplierPenaltyApplied: allocations.length > 1,
        selectedListingIds: allocations.map((a) => a.listingId)
      }
    };
  }
}
