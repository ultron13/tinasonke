import { logisticsSlaRisk } from '../../infrastructure/metrics/metrics';

export interface ShipmentRequest {
  orderId: string;
  corridor: string;
  plannedDate: string;
  quantityKg: number;
  collectionWindowStart: string;
  deliveryWindowEnd: string;
  distanceKm: number;
  coldChainRequired: boolean;
}

export interface Carrier {
  id: string;
  name: string;
  capacityKg: number;
  coldChainCapable: boolean;
  costPerKm: number;
}

export interface RoutePlan {
  shipmentId: string;
  routeBatchId: string;
  corridor: string;
  carrierId: string;
  carrierName: string;
  costPerKg: number;
  slaRiskScore: number;
  optimizerTrace: Record<string, unknown>;
}

export class LogisticsEngine {
  planShipment(request: ShipmentRequest, carriers: Carrier[], minimumViableLoadKg: number): RoutePlan {
    if (request.quantityKg <= 0) throw new Error('Shipment quantity must be positive');
    if (minimumViableLoadKg <= 0) throw new Error('Minimum viable load must be positive');

    const eligible = carriers
      .filter((c) => c.capacityKg >= request.quantityKg)
      .filter((c) => !request.coldChainRequired || c.coldChainCapable)
      .sort((a, b) => a.costPerKm - b.costPerKm);

    if (eligible.length === 0) throw new Error('No eligible carrier available');

    const carrier = eligible[0];
    const underFilledPenalty = request.quantityKg < minimumViableLoadKg ? 0.25 : 0;
    const hoursAvailable =
      (new Date(request.deliveryWindowEnd).getTime() - new Date(request.collectionWindowStart).getTime()) / 3_600_000;
    const travelHours = request.distanceKm / 65;
    const missedWindowPenalty = travelHours > hoursAvailable ? 0.5 : 0;
    const slaRiskScore = Math.min(1, underFilledPenalty + missedWindowPenalty + Math.max(0, travelHours - 24) / 48);
    const costPerKg = (request.distanceKm * carrier.costPerKm) / request.quantityKg;

    logisticsSlaRisk.observe(slaRiskScore);

    return {
      shipmentId: `ship:${request.orderId}`,
      routeBatchId: `route:${request.corridor}:${request.plannedDate}:${request.coldChainRequired}`,
      corridor: request.corridor,
      carrierId: carrier.id,
      carrierName: carrier.name,
      costPerKg: Number(costPerKg.toFixed(2)),
      slaRiskScore: Number(slaRiskScore.toFixed(4)),
      optimizerTrace: {
        groupedBy: ['corridor', 'plannedDate', 'coldChainRequired', 'viableLoad'],
        selectedCarrier: carrier.id,
        travelHours: Number(travelHours.toFixed(2)),
        hoursAvailable: Number(hoursAvailable.toFixed(2)),
        underFilledPenalty,
        missedWindowPenalty
      }
    };
  }
}
