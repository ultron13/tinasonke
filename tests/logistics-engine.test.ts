import { LogisticsEngine } from '../src/application/logistics/logistics-engine';

describe('LogisticsEngine', () => {
  it('plans shipment with eligible cold-chain carrier', () => {
    const plan = new LogisticsEngine().planShipment(
      {
        orderId: 'o1',
        corridor: 'Limpopo-Gauteng',
        plannedDate: '2026-01-02',
        quantityKg: 1000,
        collectionWindowStart: '2026-01-02T04:00:00.000Z',
        deliveryWindowEnd: '2026-01-02T16:00:00.000Z',
        distanceKm: 350,
        coldChainRequired: true
      },
      [
        { id: 'c1', name: 'Dry Carrier', capacityKg: 2000, coldChainCapable: false, costPerKm: 12 },
        { id: 'c2', name: 'Cold Carrier', capacityKg: 2000, coldChainCapable: true, costPerKm: 15 }
      ],
      800
    );

    expect(plan.carrierId).toBe('c2');
    expect(plan.costPerKg).toBeGreaterThan(0);
    expect(plan.optimizerTrace).toHaveProperty('groupedBy');
  });

  it('throws when no carrier is eligible', () => {
    expect(() =>
      new LogisticsEngine().planShipment(
        {
          orderId: 'o1',
          corridor: 'Limpopo-Gauteng',
          plannedDate: '2026-01-02',
          quantityKg: 5000,
          collectionWindowStart: '2026-01-02T04:00:00.000Z',
          deliveryWindowEnd: '2026-01-02T16:00:00.000Z',
          distanceKm: 350,
          coldChainRequired: true
        },
        [{ id: 'c1', name: 'Small', capacityKg: 1000, coldChainCapable: true, costPerKm: 12 }],
        800
      )
    ).toThrow();
  });
});
