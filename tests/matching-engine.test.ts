import { MatchingEngine } from '../src/application/matching/matching-engine';
import { demand, listings, product } from './fixtures';

describe('MatchingEngine', () => {
  it('returns ranked explainable recommendations', () => {
    const result = new MatchingEngine().recommend(demand, listings, product);

    expect(result).toHaveLength(2);
    expect(result[0].score).toBeGreaterThanOrEqual(result[1].score);
    expect(result[0].selected).toBe(true);
    expect(result[0].featureVector).toHaveProperty('priceScore');
    expect(result[0].spoilageProbability).toBeLessThan(0.35);
  });

  it('applies hard filters', () => {
    const result = new MatchingEngine().recommend(demand, [{ ...listings[0], status: 'DRAFT' }], product);
    expect(result).toHaveLength(0);
  });

  it('rejects invalid demand', () => {
    expect(() => new MatchingEngine().recommend({ ...demand, quantityKg: 0 }, listings, product)).toThrow();
  });
});
