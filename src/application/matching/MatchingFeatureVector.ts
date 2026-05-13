export interface MatchingFeatureVector {
  priceScore: number;
  proximityScore: number;
  gradeScore: number;
  freshnessScore: number;
  logisticsScore: number;
  reliabilityScore: number;
  buyerScore: number;
  availabilityScore: number;
  spoilageScore: number;
  impactScore: number;
  marginScore: number;
  spoilageProbability: number;
  coldChainRiskScore: number;
  transitHours: number;
}
