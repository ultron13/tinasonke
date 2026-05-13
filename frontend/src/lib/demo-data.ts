import type {
  Carrier,
  DemandLine,
  MatchingRequest,
  OrderConfirmRequest,
  ProduceListing,
  ProductProfile,
  ShipmentPlanRequest,
  WhatsAppWebhookRequest
} from '../types/api';

export const tomatoProfile: ProductProfile = {
  productId: 'tomato',
  productName: 'Tomatoes',
  maxTransitHours: 36,
  idealTransitHours: 24,
  baseSpoilageRatePerHour: 0.008,
  unrefrigeratedPenalty: 0.12,
  targetMinTempC: 10,
  targetMaxTempC: 15
};

export const gautengRestaurantDemand: DemandLine = {
  demandId: 'demand-jhb-tomato-001',
  buyerId: 'restaurant-jhb-001',
  productId: 'tomato',
  quantityKg: 900,
  acceptedGrades: ['A', 'B'],
  maxDeliveredPricePerKg: 14.5,
  deliveryWindowStart: '2026-05-14T08:00:00.000Z',
  deliveryWindowEnd: '2026-05-14T13:00:00.000Z',
  allowsSubstitution: true,
  buyerReliabilityScore: 0.92,
  destination: {
    lat: -26.2041,
    lng: 28.0473,
    address: 'Braamfontein, Johannesburg, Gauteng'
  }
};

export const limpopoListings: ProduceListing[] = [
  {
    listingId: 'listing-limpopo-001',
    sellerId: 'coop-tzaneen-001',
    productId: 'tomato',
    grade: 'A',
    status: 'ACTIVE',
    availableQuantityKg: 620,
    farmGatePricePerKg: 8.25,
    harvestDate: '2026-05-13T04:00:00.000Z',
    collectionWindowStart: '2026-05-13T10:00:00.000Z',
    collectionWindowEnd: '2026-05-13T15:00:00.000Z',
    supplierComplianceStatus: 'APPROVED',
    supplierReliabilityScore: 0.89,
    smallholderImpactScore: 0.95,
    collectionPoint: {
      id: 'cp-tzaneen-1',
      lat: -23.8332,
      lng: 30.1635,
      address: 'Tzaneen Collection Hub, Limpopo'
    }
  },
  {
    listingId: 'listing-limpopo-002',
    sellerId: 'farm-polokwane-002',
    productId: 'tomato',
    grade: 'B',
    status: 'ACTIVE',
    availableQuantityKg: 420,
    farmGatePricePerKg: 7.85,
    harvestDate: '2026-05-13T05:30:00.000Z',
    collectionWindowStart: '2026-05-13T11:00:00.000Z',
    collectionWindowEnd: '2026-05-13T16:00:00.000Z',
    supplierComplianceStatus: 'APPROVED',
    supplierReliabilityScore: 0.81,
    smallholderImpactScore: 0.88,
    collectionPoint: {
      id: 'cp-polokwane-1',
      lat: -23.9045,
      lng: 29.4689,
      address: 'Polokwane Fresh Produce Point, Limpopo'
    }
  },
  {
    listingId: 'listing-limpopo-003',
    sellerId: 'farm-mooketsi-003',
    productId: 'tomato',
    grade: 'A',
    status: 'ACTIVE',
    availableQuantityKg: 300,
    farmGatePricePerKg: 8.55,
    harvestDate: '2026-05-12T16:00:00.000Z',
    collectionWindowStart: '2026-05-13T08:00:00.000Z',
    collectionWindowEnd: '2026-05-13T12:00:00.000Z',
    supplierComplianceStatus: 'APPROVED',
    supplierReliabilityScore: 0.76,
    smallholderImpactScore: 0.91,
    collectionPoint: {
      id: 'cp-mooketsi-1',
      lat: -23.6284,
      lng: 30.0571,
      address: 'Mooketsi Packhouse, Limpopo'
    }
  }
];

export const matchingDemoRequest: MatchingRequest = {
  demand: gautengRestaurantDemand,
  listings: limpopoListings,
  product: tomatoProfile,
  corridorSupported: true,
  currentLogisticsCapacityKg: 1500
};

export const carriers: Carrier[] = [
  {
    carrierId: 'carrier-cold-001',
    name: 'Limpopo Gauteng Cold Chain',
    capacityKg: 1500,
    coldChainCapable: true,
    costPerKm: 18,
    reliabilityScore: 0.9
  },
  {
    carrierId: 'carrier-dry-002',
    name: 'Regional Produce Runner',
    capacityKg: 900,
    coldChainCapable: false,
    costPerKm: 13,
    reliabilityScore: 0.82
  }
];

export const shipmentDemoRequest: ShipmentPlanRequest = {
  request: {
    orderId: 'order-demo-001',
    corridorId: 'limpopo-gauteng',
    productId: 'tomato',
    quantityKg: 900,
    collectionAddress: 'Tzaneen Collection Hub, Limpopo',
    deliveryAddress: 'Braamfontein, Johannesburg, Gauteng',
    collectionWindowStart: '2026-05-13T10:00:00.000Z',
    collectionWindowEnd: '2026-05-13T15:00:00.000Z',
    deliveryWindowStart: '2026-05-14T08:00:00.000Z',
    deliveryWindowEnd: '2026-05-14T13:00:00.000Z',
    coldChainRequired: true,
    estimatedDistanceKm: 430
  },
  carriers,
  minimumViableLoadKg: 700
};

export const orderDemoRequest: OrderConfirmRequest = {
  buyerId: 'restaurant-jhb-001',
  idempotencyKey: 'web-demo-order-001',
  commissionMonth: 1,
  lines: [
    {
      productId: 'tomato',
      productName: 'Tomatoes',
      quantityKg: 900,
      unitPrice: 13.8
    }
  ]
};

export const whatsappDemoRequest: WhatsAppWebhookRequest = {
  providerMessageId: 'web-demo-wa-001',
  from: '+27123456789',
  body: 'hello'
};
