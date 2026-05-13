import { BuyerDemand } from '../../domain/demand/BuyerDemand';
import { ProduceListing } from '../../domain/supply/ProduceListing';
import { Product } from '../../domain/catalog/Product';
import { hoursBetween } from '../../shared/time';
import { matchingScoreDistribution } from '../../infrastructure/metrics/metricsRegistry';
import { MatchingFeatureVector } from './MatchingFeatureVector';

export interface MatchRecommendation {
  demandId: string;
  listingId: string;
  score: number;
  expectedDeliveredPricePerKg: number;
  expectedGrossMarginPerKg: number;
  shrinkageBufferKg: number;
  collectionPlanCandidate: {
    collectionPoint: string;
    collectionWindowStart: Date;
    collectionWindowEnd: Date;
  };
  aggregationCandidateId: string;
  featureVector: MatchingFeatureVector;
  modelVersion: string;
  selected: boolean;
  rejectionReason?: string;
}

export interface MatchingOptions {
  corridorSupported: boolean;
  coldChainAvailable: boolean;
  estimatedLogisticsCostPerKg: number;
  platformTargetMarginPerKg: number;
  maxSpoilageProbability: number;
  estimatedTransitHours: number;
}

const weights = {
  priceScore: 0.18,
  proximityScore: 0.12,
  gradeScore: 0.12,
  freshnessScore: 0.13,
  logisticsScore: 0.12,
  reliabilityScore: 0.14,
  buyerScore: 0.04,
  availabilityScore: 0.07,
  spoilageScore: 0.05,
  impactScore: 0.02,
  marginScore: 0.01
};

function clamp(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export class MatchingEngine {
  recommend(
    demand: BuyerDemand,
    listings: ProduceListing[],
    product: Product,
    options: MatchingOptions
  ): MatchRecommendation[] {
    const results = listings
      .map((listing) => this.scoreListing(demand, listing, product, options))
      .filter((item): item is MatchRecommendation => item !== null)
      .sort((a, b) => b.score - a.score);

    results.forEach((item, index) => {
      item.selected = index === 0;
      matchingScoreDistribution.observe(item.score);
    });

    return results;
  }

  private scoreListing(
    demand: BuyerDemand,
    listingEntity: ProduceListing,
    product: Product,
    options: MatchingOptions
  ): MatchRecommendation | null {
    const listing = listingEntity.data;
    const availableQuantity = listingEntity.availableQuantityKg;
    const transitHours = options.estimatedTransitHours || hoursBetween(listing.harvestDate, demand.deliveryWindowEnd);
    const spoilageProbability = clamp(
      transitHours * product.perishability.baseSpoilageRatePerHour +
        (options.coldChainAvailable ? 0 : product.perishability.unrefrigeratedPenalty)
    );

    if (listing.status !== 'ACTIVE' && listing.status !== 'RESERVED') return null;
    if (listing.productId !== demand.productId) return null;
    if (availableQuantity <= 0) return null;
    if (listing.collectionWindowEnd > demand.deliveryWindowEnd) return null;
    if (!demand.acceptedGrades.includes(listing.grade) && !demand.allowsSubstitution) return null;
    if (listing.supplierComplianceStatus !== 'APPROVED') return null;
    if (!options.corridorSupported) return null;
    if (spoilageProbability >= options.maxSpoilageProbability) return null;
    if (transitHours > product.perishability.maxTransitHours) return null;

    const deliveredPrice = listing.farmGatePricePerKg + options.estimatedLogisticsCostPerKg;
    if (deliveredPrice > demand.maxDeliveredPricePerKg) return null;

    const priceScore = clamp(1 - deliveredPrice / demand.maxDeliveredPricePerKg);
    const proximityScore = 0.8;
    const gradeScore = demand.acceptedGrades.includes(listing.grade) ? 1 : 0.65;
    const freshnessScore = clamp(1 - transitHours / product.perishability.maxTransitHours);
    const logisticsScore = options.coldChainAvailable ? 0.95 : 0.55;
    const reliabilityScore = clamp(listing.supplierReliabilityScore);
    const buyerScore = clamp(demand.buyerReliabilityScore);
    const availabilityScore = clamp(availableQuantity / demand.quantityKg);
    const spoilageScore = clamp(1 - spoilageProbability);
    const impactScore = clamp(listing.smallholderImpactScore);
    const expectedGrossMarginPerKg = demand.maxDeliveredPricePerKg - deliveredPrice;
    const marginScore = clamp(expectedGrossMarginPerKg / Math.max(options.platformTargetMarginPerKg, 0.01));
    const coldChainRiskScore = clamp(spoilageProbability + (options.coldChainAvailable ? 0.05 : 0.3));

    const featureVector: MatchingFeatureVector = {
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
      marginScore,
      spoilageProbability,
      coldChainRiskScore,
      transitHours
    };

    const score = Number(
      Object.entries(weights)
        .reduce((sum, [key, weight]) => sum + featureVector[key as keyof typeof weights] * weight, 0)
        .toFixed(4)
    );

    return {
      demandId: demand.id,
      listingId: listing.id,
      score,
      expectedDeliveredPricePerKg: Number(deliveredPrice.toFixed(2)),
      expectedGrossMarginPerKg: Number(expectedGrossMarginPerKg.toFixed(2)),
      shrinkageBufferKg: Number((demand.quantityKg * spoilageProbability).toFixed(2)),
      collectionPlanCandidate: {
        collectionPoint: listing.collectionPoint,
        collectionWindowStart: listing.collectionWindowStart,
        collectionWindowEnd: listing.collectionWindowEnd
      },
      aggregationCandidateId: `${demand.id}:${listing.productId}:${listing.grade}`,
      featureVector,
      modelVersion: 'heuristic-v1',
      selected: false
    };
  }
}
