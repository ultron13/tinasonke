import { AggregationService } from '../src/application/aggregation/aggregation-service';
import { MatchingEngine } from '../src/application/matching/matching-engine';
import { demand, listings, product } from './fixtures';

describe('AggregationService', () => {
  it('prefers single listing fulfilment when possible', () => {
    const recommendations = new MatchingEngine().recommend(demand, listings, product);
    const plan = new AggregationService().createBatchPlan(demand.id, 1000, listings, recommendations);

    expect(plan.supplierCount).toBe(1);
    expect(plan.totalQuantityKg).toBe(1000);
  });

  it('greedily builds a multi-supplier batch', () => {
    const constrained = listings.map((l) => ({ ...l, quantityKg: 600 }));
    const recommendations = new MatchingEngine().recommend(demand, constrained, product);
    const plan = new AggregationService().createBatchPlan(demand.id, 1000, constrained, recommendations);

    expect(plan.supplierCount).toBe(2);
    expect(plan.items.reduce((s, i) => s + i.quantityKg, 0)).toBe(1000);
  });

  it('throws on insufficient supply', () => {
    const recommendations = new MatchingEngine().recommend(demand, [listings[1]], product);
    expect(() => new AggregationService().createBatchPlan(demand.id, 1000, [listings[1]], recommendations)).toThrow();
  });
});
