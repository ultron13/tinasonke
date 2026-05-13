import { describe, expect, it } from 'vitest';
import { MatchingEngine } from '../../src/application/matching/MatchingEngine';
import { tomatoProduct } from '../../src/domain/catalog/Product';
import { ProduceListing } from '../../src/domain/supply/ProduceListing';
import { demand, listing, matchingOptions } from '../fixtures';

describe('MatchingEngine', () => {
  it('returns ranked explainable recommendations', () => {
    const engine = new MatchingEngine();
    const recommendations = engine.recommend(
      demand(),
      [
        new ProduceListing(listing({ id: 'listing-good', farmGatePricePerKg: 8, supplierReliabilityScore: 0.95 })),
        new ProduceListing(listing({ id: 'listing-ok', farmGatePricePerKg: 9.5, supplierReliabilityScore: 0.7 }))
      ],
      tomatoProduct,
      matchingOptions()
    );

    expect(recommendations).toHaveLength(2);
    expect(recommendations[0].score).toBeGreaterThan(recommendations[1].score);
    expect(recommendations[0].featureVector.spoilageProbability).toBeGreaterThan(0);
    expect(recommendations[0].selected).toBe(true);
  });

  it('applies hard filters', () => {
    const engine = new MatchingEngine();
    const recommendations = engine.recommend(
      demand(),
      [new ProduceListing(listing({ supplierComplianceStatus: 'PENDING' }))],
      tomatoProduct,
      matchingOptions()
    );

    expect(recommendations).toHaveLength(0);
  });
});
