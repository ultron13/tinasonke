export interface BuyerDemand {
  id: string;
  buyerId: string;
  productId: string;
  productName: string;
  quantityKg: number;
  acceptedGrades: string[];
  maxDeliveredPricePerKg: number;
  deliveryWindowStart: Date;
  deliveryWindowEnd: Date;
  destination: string;
  destinationLatitude?: number;
  destinationLongitude?: number;
  allowsSubstitution: boolean;
  buyerReliabilityScore: number;
}
