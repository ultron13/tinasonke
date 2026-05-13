import type { MatchRecommendation, ProduceListingInput } from '../matching/types';

export interface AggregationPlan {
  id: string;
  demandId: string;
  targetQuantityKg: number;
  totalQuantityKg: number;
  supplierCount: number;
  items: Array<{ listingId: string; quantityKg: number; score: number }>;
}

export class AggregationService {
  createBatchPlan(
    demandId: string,
    targetQuantityKg: number,
    listings: ProduceListingInput[],
    recommendations: MatchRecommendation[],
    maxSuppliers = 5
  ): AggregationPlan {
    if (targetQuantityKg <= 0) throw new Error('Target quantity must be positive');
    if (maxSuppliers < 1) throw new Error('Maximum suppliers must be at least one');

    const recommendationByListing = new Map(recommendations.map((r) => [r.listingId, r]));
    const sorted = [...listings]
      .filter((l) => recommendationByListing.has(l.id))
      .sort((a, b) => recommendationByListing.get(b.id)!.score - recommendationByListing.get(a.id)!.score);

    const sufficientSingle = sorted.find((l) => l.quantityKg - l.reservedQuantityKg >= targetQuantityKg);
    if (sufficientSingle) {
      return {
        id: `agg:${demandId}`,
        demandId,
        targetQuantityKg,
        totalQuantityKg: targetQuantityKg,
        supplierCount: 1,
        items: [{ listingId: sufficientSingle.id, quantityKg: targetQuantityKg, score: recommendationByListing.get(sufficientSingle.id)!.score }]
      };
    }

    const items: AggregationPlan['items'] = [];
    let remaining = targetQuantityKg;

    for (const listing of sorted.slice(0, maxSuppliers)) {
      if (remaining <= 0) break;
      const available = Math.max(0, listing.quantityKg - listing.reservedQuantityKg);
      if (available <= 0) continue;
      const quantityKg = Math.min(available, remaining);
      items.push({ listingId: listing.id, quantityKg, score: recommendationByListing.get(listing.id)!.score });
      remaining -= quantityKg;
    }

    if (remaining > 0) throw new Error('Insufficient recommended supply to fulfil demand');

    return {
      id: `agg:${demandId}`,
      demandId,
      targetQuantityKg,
      totalQuantityKg: targetQuantityKg,
      supplierCount: items.length,
      items
    };
  }
}
