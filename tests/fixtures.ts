import { signTestToken } from '../src/interfaces/http/middleware/auth';
import type { DemandLine, ProduceListingInput, ProductPerishability } from '../src/application/matching/types';

export const opsToken = signTestToken({ sub: 'u1', role: 'OPS', organizationId: 'org1' });
export const buyerToken = signTestToken({ sub: 'u2', role: 'BUYER', organizationId: 'buyer1' });

export const product: ProductPerishability = {
  maxTransitHours: 36,
  idealTransitHours: 24,
  baseSpoilageRatePerHour: 0.006,
  unrefrigeratedPenalty: 0.08
};

export const demand: DemandLine = {
  id: 'd1',
  productId: 'tomato',
  quantityKg: 1000,
  acceptedGrades: ['A', 'B'],
  maxDeliveredPricePerKg: 16,
  deliveryWindowStart: new Date('2026-01-02T08:00:00.000Z').toISOString(),
  deliveryWindowEnd: new Date('2026-01-02T16:00:00.000Z').toISOString(),
  allowsSubstitution: false,
  buyerReliabilityScore: 0.9
};

export const listings: ProduceListingInput[] = [
  {
    id: 'l1',
    productId: 'tomato',
    status: 'ACTIVE',
    sellerComplianceStatus: 'APPROVED',
    grade: 'A',
    quantityKg: 1200,
    reservedQuantityKg: 0,
    farmGatePricePerKg: 9,
    harvestDate: new Date('2026-01-01T08:00:00.000Z').toISOString(),
    collectionWindowStart: new Date('2026-01-02T04:00:00.000Z').toISOString(),
    collectionWindowEnd: new Date('2026-01-02T06:00:00.000Z').toISOString(),
    distanceKm: 320,
    supplierReliabilityScore: 0.95,
    coldChainAvailable: true,
    estimatedTransitHours: 10,
    bbbeeImpactScore: 0.8
  },
  {
    id: 'l2',
    productId: 'tomato',
    status: 'ACTIVE',
    sellerComplianceStatus: 'APPROVED',
    grade: 'B',
    quantityKg: 500,
    reservedQuantityKg: 0,
    farmGatePricePerKg: 8,
    harvestDate: new Date('2026-01-01T10:00:00.000Z').toISOString(),
    collectionWindowStart: new Date('2026-01-02T04:00:00.000Z').toISOString(),
    collectionWindowEnd: new Date('2026-01-02T06:00:00.000Z').toISOString(),
    distanceKm: 360,
    supplierReliabilityScore: 0.8,
    coldChainAvailable: true,
    estimatedTransitHours: 11,
    bbbeeImpactScore: 1
  }
];
