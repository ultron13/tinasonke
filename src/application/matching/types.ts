export interface DemandLine {
  id: string;
  productId: string;
  quantityKg: number;
  acceptedGrades: string[];
  maxDeliveredPricePerKg: number;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
  allowsSubstitution: boolean;
  buyerReliabilityScore: number;
}

export interface ProduceListingInput {
  id: string;
  productId: string;
  status: 'ACTIVE' | string;
  sellerComplianceStatus: 'APPROVED' | string;
  grade: string;
  quantityKg: number;
  reservedQuantityKg: number;
  farmGatePricePerKg: number;
  harvestDate: string;
  collectionWindowStart: string;
  collectionWindowEnd: string;
  distanceKm: number;
  supplierReliabilityScore: number;
  coldChainAvailable: boolean;
  estimatedTransitHours: number;
  bbbeeImpactScore: number;
}

export interface ProductPerishability {
  maxTransitHours: number;
  idealTransitHours: number;
  baseSpoilageRatePerHour: number;
  unrefrigeratedPenalty: number;
}

export interface MatchRecommendation {
  listingId: string;
  score: number;
  selected: boolean;
  expectedDeliveredPricePerKg: number;
  expectedGrossMarginPerKg: number;
  shrinkageBuffer: number;
  collectionPlanCandidate: string;
  aggregationCandidateId: string;
  spoilageProbability: number;
  coldChainRiskScore: number;
  featureVector: Record<string, number>;
  modelVersion: string;
}
