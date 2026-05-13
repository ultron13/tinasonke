import { describe, expect, it } from 'vitest';
import { AggregationPlanner } from '../../src/application/aggregation/AggregationPlanner';
import { ProduceListing } from '../../src/domain/supply/ProduceListing';
import { demand, listing } from '../fixtures';

describe('AggregationPlanner', () => {
  it('prefers single listing fulfilment', () => {
    const planner = new AggregationPlanner();
    const plan = planner.createPlan(
      demand(),
      [new ProduceListing(listing())],
      [
        {
          demandId: 'demand-1',
          listingId: 'listing-1',
          score: 0.9,
          expectedDeliveredPricePerKg: 10,
          expectedGrossMarginPerKg: 2,
          shrinkageBufferKg: 10,
          collectionPlanCandidate: {
            collectionPoint: 'Hub',
            collectionWindowStart: new Date(),
            collectionWindowEnd: new Date()
          },
          aggregationCandidateId: 'agg-1',
          featureVector: {
            priceScore: 1,
            proximityScore: 1,
            gradeScore: 1,
            freshnessScore: 1,
            logisticsScore: 1,
            reliabilityScore: 1,
            buyerScore: 1,
            availabilityScore: 1,
            spoilageScore: 1,
            impactScore: 1,
            marginScore: 1,
            spoilageProbability: 0.1,
            coldChainRiskScore: 0.1,
            transitHours: 10
          },
          modelVersion: 'test',
          selected: true
        }
      ],
      'batch-1'
    );

    expect(plan.supplierCount).toBe(1);
    expect(plan.fillRate).toBe(1);
  });

  it('builds greedy multi-supplier batch', () => {
    const planner = new AggregationPlanner();
    const listings = [
      new ProduceListing(listing({ id: 'l1', sellerId: 's1', quantityKg: 300 })),
      new ProduceListing(listing({ id: 'l2', sellerId: 's2', quantityKg: 250 }))
    ];
    const recommendations = listings.map((item, index) => ({
      demandId: 'demand-1',
      listingId: item.data.id,
      score: 0.9 - index * 0.1,
      expectedDeliveredPricePerKg: 10,
      expectedGrossMarginPerKg: 2,
      shrinkageBufferKg: 10,
      collectionPlanCandidate: {
        collectionPoint: 'Hub',
        collectionWindowStart: new Date(),
        collectionWindowEnd: new Date()
      },
      aggregationCandidateId: 'agg',
      featureVector: {
        priceScore: 1,
        proximityScore: 1,
        gradeScore: 1,
        freshnessScore: 1,
        logisticsScore: 1,
        reliabilityScore: 1,
        buyerScore: 1,
        availabilityScore: 1,
        spoilageScore: 1,
        impactScore: 1,
        marginScore: 1,
        spoilageProbability: 0.1,
        coldChainRiskScore: 0.1,
        transitHours: 10
      },
      modelVersion: 'test',
      selected: index === 0
    }));

    const plan = planner.createPlan(demand(), listings, recommendations, 'batch-1');
    expect(plan.supplierCount).toBe(2);
    expect(plan.totalQuantityKg).toBe(500);
  });
});
