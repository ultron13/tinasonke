import { matchingScoreDistribution, spoilageRate } from '../../infrastructure/metrics/metrics';
import type { DemandLine, MatchRecommendation, ProduceListingInput, ProductPerishability } from './types';

const MODEL_VERSION = 'heuristic-v1';

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function hoursBetween(a: string, b: string): number {
  const diff = new Date(b).getTime() - new Date(a).getTime();
  if (!Number.isFinite(diff)) return Number.NaN;
  return diff / 3_600_000;
}

export class MatchingEngine {
  recommend(
    demand: DemandLine,
    listings: ProduceListingInput[],
    product: ProductPerishability,
    corridorSupported = true
  ): MatchRecommendation[] {
    if (demand.quantityKg <= 0) throw new Error('Demand quantity must be positive');
    if (demand.maxDeliveredPricePerKg <= 0) throw new Error('Maximum delivered price must be positive');

    const recommendations = listings
      .filter((listing) => this.passesHardFilters(demand, listing, product, corridorSupported))
      .map((listing) => this.scoreListing(demand, listing, product))
      .sort((a, b) => b.score - a.score)
      .map((recommendation, index) => ({ ...recommendation, selected: index === 0 }));

    recommendations.forEach((r) => {
      matchingScoreDistribution.observe(r.score);
      spoilageRate.observe(r.spoilageProbability);
    });

    return recommendations;
  }

  private passesHardFilters(
    demand: DemandLine,
    listing: ProduceListingInput,
    product: ProductPerishability,
    corridorSupported: boolean
  ): boolean {
    const available = listing.quantityKg - listing.reservedQuantityKg;
    const gradeOk = demand.acceptedGrades.includes(listing.grade) || demand.allowsSubstitution;
    const collectionBeforeDelivery =
      new Date(listing.collectionWindowEnd).getTime() <= new Date(demand.deliveryWindowEnd).getTime();
    const spoilageProbability = this.spoilageProbability(listing, product);

    return (
      listing.status === 'ACTIVE' &&
      listing.productId === demand.productId &&
      available > 0 &&
      collectionBeforeDelivery &&
      gradeOk &&
      listing.sellerComplianceStatus === 'APPROVED' &&
      corridorSupported &&
      spoilageProbability < 0.35 &&
      listing.estimatedTransitHours <= product.maxTransitHours
    );
  }

  private scoreListing(
    demand: DemandLine,
    listing: ProduceListingInput,
    product: ProductPerishability
  ): MatchRecommendation {
    const deliveredPrice = listing.farmGatePricePerKg + this.logisticsCostPerKg(listing.distanceKm);
    const margin = Math.max(0, demand.maxDeliveredPricePerKg - deliveredPrice);

    const priceScore = clamp(1 - deliveredPrice / demand.maxDeliveredPricePerKg);
    const proximityScore = clamp(1 - listing.distanceKm / 600);
    const gradeScore = demand.acceptedGrades.includes(listing.grade) ? 1 : 0.65;
    const freshnessHours = Math.max(0, hoursBetween(listing.harvestDate, demand.deliveryWindowEnd));
    const freshnessScore = clamp(1 - freshnessHours / product.maxTransitHours);
    const logisticsScore = clamp((listing.coldChainAvailable ? 0.9 : 0.55) - listing.distanceKm / 1200);
    const reliabilityScore = clamp(listing.supplierReliabilityScore);
    const buyerScore = clamp(demand.buyerReliabilityScore);
    const availabilityScore = clamp((listing.quantityKg - listing.reservedQuantityKg) / demand.quantityKg);
    const spoilage = this.spoilageProbability(listing, product);
    const spoilageScore = clamp(1 - spoilage);
    const impactScore = clamp(listing.bbbeeImpactScore);
    const marginScore = clamp(margin / demand.maxDeliveredPricePerKg);

    const score =
      priceScore * 0.18 +
      proximityScore * 0.12 +
      gradeScore * 0.12 +
      freshnessScore * 0.13 +
      logisticsScore * 0.12 +
      reliabilityScore * 0.14 +
      buyerScore * 0.04 +
      availabilityScore * 0.07 +
      spoilageScore * 0.05 +
      impactScore * 0.02 +
      marginScore * 0.01;

    const coldChainRiskScore = clamp((listing.coldChainAvailable ? 0.15 : 0.65) + listing.estimatedTransitHours / 100);

    return {
      listingId: listing.id,
      score: Number(score.toFixed(4)),
      selected: false,
      expectedDeliveredPricePerKg: Number(deliveredPrice.toFixed(2)),
      expectedGrossMarginPerKg: Number(margin.toFixed(2)),
      shrinkageBuffer: Number((spoilage * 1.2).toFixed(4)),
      collectionPlanCandidate: `collect:${listing.id}`,
      aggregationCandidateId: `agg:${demand.id}`,
      spoilageProbability: Number(spoilage.toFixed(4)),
      coldChainRiskScore: Number(coldChainRiskScore.toFixed(4)),
      featureVector: {
        priceScore,
        proximityScore,
        gradeScore,
        freshnessScore,
        logisticsScore,
        reliabilityScore,
        buyerScore,
        availabilityScore,
        spoilageScore,
        impactScore,
        marginScore
      },
      modelVersion: MODEL_VERSION
    };
  }

  private logisticsCostPerKg(distanceKm: number): number {
    return 1.25 + distanceKm * 0.012;
  }

  private spoilageProbability(listing: ProduceListingInput, product: ProductPerishability): number {
    const base = listing.estimatedTransitHours * product.baseSpoilageRatePerHour;
    const penalty = listing.coldChainAvailable ? 0 : product.unrefrigeratedPenalty;
    return clamp(base + penalty);
  }
}
