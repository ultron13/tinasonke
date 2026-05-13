export type Role =
  | 'ADMIN'
  | 'OPS'
  | 'FIELD_AGENT'
  | 'FARMER'
  | 'BUYER'
  | 'DRIVER'
  | 'FINANCE'
  | 'GOVERNMENT_BUYER';

export interface ApiErrorBody {
  error?: string;
  message?: string;
  details?: unknown;
  correlationId?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  roles: Role[];
  organizationId?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface HealthResponse {
  status: string;
  service?: string;
  uptimeSeconds?: number;
  timestamp?: string;
}

export interface DashboardSummary {
  activeOrders: number;
  openDemandLines: number;
  activeListingsKg: number;
  shipmentsAtRisk: number;
  payoutSlaBreaches: number;
  corridorVolumeKgMonthToDate: number;
  grossMarginPerKg: number;
}

export interface ProductProfile {
  productId: string;
  productName: string;
  maxTransitHours: number;
  idealTransitHours: number;
  baseSpoilageRatePerHour: number;
  unrefrigeratedPenalty: number;
  targetTemperatureMinC?: number;
  targetTemperatureMaxC?: number;
}

export interface MatchFeatureVector {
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
}

export interface MatchRecommendation {
  id: string;
  demandId: string;
  listingId: string;
  productName: string;
  supplierName: string;
  availableQuantityKg: number;
  recommendedQuantityKg: number;
  grade: string;
  score: number;
  expectedDeliveredPricePerKg: number;
  expectedGrossMarginPerKg: number;
  shrinkageBufferKg: number;
  aggregationCandidateId?: string;
  spoilageProbability: number;
  coldChainRiskScore: number;
  featureVector: MatchFeatureVector;
  explanation: string[];
}

export interface MatchingResponse {
  recommendations: MatchRecommendation[];
  correlationId?: string;
}

export interface AggregationBatchRequest {
  demandId: string;
  selectedListingIds: string[];
}

export interface AggregationBatchResponse {
  batchId: string;
  demandId: string;
  totalQuantityKg: number;
  supplierCount: number;
  status: 'PLANNED' | 'RESERVED' | 'FAILED';
}

export interface RoutePlanRequest {
  corridorId: string;
  plannedDate: string;
  coldChainRequired: boolean;
  shipmentIds: string[];
}

export interface RouteStop {
  id: string;
  type: 'COLLECTION' | 'HUB' | 'DELIVERY';
  organizationName: string;
  windowStart: string;
  windowEnd: string;
  sequence: number;
}

export interface RoutePlanResponse {
  routeBatchId: string;
  corridorName: string;
  plannedDate: string;
  carrierName: string;
  totalDistanceKm: number;
  totalLoadKg: number;
  costPerKg: number;
  slaRiskScore: number;
  coldChainRequired: boolean;
  stops: RouteStop[];
  optimizerTrace: string[];
}

export type OrderStatus =
  | 'DRAFT'
  | 'QUOTED'
  | 'CONFIRMED'
  | 'ALLOCATED'
  | 'IN_COLLECTION'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'ACCEPTED'
  | 'INVOICED'
  | 'PAID'
  | 'CLOSED'
  | 'CANCELLED'
  | 'PARTIALLY_FULFILLED'
  | 'DISPUTED'
  | 'REFUNDED';

export interface OrderSummary {
  id: string;
  buyerName: string;
  status: OrderStatus;
  productName: string;
  quantityKg: number;
  deliveredPricePerKg: number;
  deliveryWindowStart: string;
  deliveryWindowEnd: string;
  correlationId?: string;
}

export interface WhatsAppSession {
  id: string;
  phoneNumberMasked: string;
  currentState: string;
  roleContext?: Role;
  selectedOrganizationName?: string;
  handoff: boolean;
  expiresAt: string;
  updatedAt: string;
}

export interface SendWhatsAppMessageRequest {
  to: string;
  body: string;
}

export interface SendWhatsAppMessageResponse {
  outboundMessageId: string;
  status: 'QUEUED' | 'SENT';
}
