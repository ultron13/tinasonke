import { logisticsSlaRisk } from '../../infrastructure/metrics/metricsRegistry';

export interface ShipmentInput {
  id?: string;
  orderId?: string;
  corridor: string;
  totalKg: number;
  pickupPoints: Array<{ name: string; windowStart: Date; windowEnd: Date }>;
  deliveryStops: Array<{ name: string; windowStart: Date; windowEnd: Date; distanceKm?: number }>;
  plannedDate: Date;
  coldChainRequired: boolean;
}

export interface CarrierOption {
  id: string;
  name: string;
  capacityKg: number;
  coldChainCapable: boolean;
  baseCost: number;
  costPerKm: number;
}

export interface RoutePlan {
  shipmentId: string;
  corridor: string;
  status: 'PLANNED';
  assignedCarrierId: string;
  totalKg: number;
  projectedDistanceKm: number;
  projectedCostPerKg: number;
  slaRiskScore: number;
  shrinkageBufferKg: number;
  collectionSequence: string[];
  deliverySequence: string[];
  trace: Record<string, unknown>;
}

export class RoutePlanningEngine {
  plan(input: ShipmentInput, carriers: CarrierOption[]): RoutePlan {
    const eligible = carriers
      .filter((carrier) => carrier.capacityKg >= input.totalKg)
      .filter((carrier) => !input.coldChainRequired || carrier.coldChainCapable)
      .sort((a, b) => a.baseCost + a.costPerKm - (b.baseCost + b.costPerKm));

    if (eligible.length === 0) {
      throw new Error('No eligible carrier for shipment');
    }

    const projectedDistanceKm =
      380 + input.pickupPoints.length * 15 + input.deliveryStops.reduce((sum, stop) => sum + (stop.distanceKm ?? 8), 0);
    const carrier = eligible[0];
    const projectedCost = carrier.baseCost + projectedDistanceKm * carrier.costPerKm;
    const projectedCostPerKg = Number((projectedCost / input.totalKg).toFixed(2));
    const collectionSequence = input.pickupPoints
      .slice()
      .sort((a, b) => a.windowStart.getTime() - b.windowStart.getTime())
      .map((point) => point.name);
    const deliverySequence = input.deliveryStops
      .slice()
      .sort((a, b) => a.windowEnd.getTime() - b.windowEnd.getTime())
      .map((stop) => stop.name);

    const underfillPenalty = input.totalKg / carrier.capacityKg < 0.5 ? 0.25 : 0;
    const coldChainPenalty = input.coldChainRequired && !carrier.coldChainCapable ? 0.5 : 0;
    const stopPenalty = Math.min(0.3, (input.pickupPoints.length + input.deliveryStops.length) * 0.03);
    const slaRiskScore = Number(Math.min(1, underfillPenalty + coldChainPenalty + stopPenalty).toFixed(4));
    logisticsSlaRisk.observe(slaRiskScore);

    return {
      shipmentId: input.id ?? `shipment-${Date.now()}`,
      corridor: input.corridor,
      status: 'PLANNED',
      assignedCarrierId: carrier.id,
      totalKg: input.totalKg,
      projectedDistanceKm,
      projectedCostPerKg,
      slaRiskScore,
      shrinkageBufferKg: Number((input.totalKg * 0.03).toFixed(2)),
      collectionSequence,
      deliverySequence,
      trace: {
        heuristic: 'corridor-window-capacity-v1',
        carrierCandidates: carriers.length,
        eligibleCarriers: eligible.map((c) => c.id),
        selectedCarrierId: carrier.id
      }
    };
  }
}
