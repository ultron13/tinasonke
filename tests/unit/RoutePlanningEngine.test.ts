import { describe, expect, it } from 'vitest';
import { RoutePlanningEngine } from '../../src/application/logistics/RoutePlanningEngine';

describe('RoutePlanningEngine', () => {
  it('plans route and estimates cost per kg', () => {
    const engine = new RoutePlanningEngine();
    const plan = engine.plan(
      {
        corridor: 'Limpopo-Gauteng',
        totalKg: 1000,
        coldChainRequired: true,
        plannedDate: new Date(),
        pickupPoints: [{ name: 'Farm A', windowStart: new Date('2026-01-01T08:00:00Z'), windowEnd: new Date('2026-01-01T10:00:00Z') }],
        deliveryStops: [{ name: 'Restaurant A', windowStart: new Date('2026-01-01T18:00:00Z'), windowEnd: new Date('2026-01-01T20:00:00Z') }]
      },
      [{ id: 'carrier-1', name: 'Cold Carrier', capacityKg: 1200, coldChainCapable: true, baseCost: 1000, costPerKm: 8 }]
    );

    expect(plan.assignedCarrierId).toBe('carrier-1');
    expect(plan.projectedCostPerKg).toBeGreaterThan(0);
    expect(plan.slaRiskScore).toBeGreaterThanOrEqual(0);
  });

  it('throws when no carrier is eligible', () => {
    const engine = new RoutePlanningEngine();
    expect(() =>
      engine.plan(
        {
          corridor: 'Limpopo-Gauteng',
          totalKg: 2000,
          coldChainRequired: true,
          plannedDate: new Date(),
          pickupPoints: [],
          deliveryStops: []
        },
        [{ id: 'carrier-1', name: 'Small', capacityKg: 1000, coldChainCapable: true, baseCost: 1, costPerKm: 1 }]
      )
    ).toThrow('No eligible carrier');
  });
});
