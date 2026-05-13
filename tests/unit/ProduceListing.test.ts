import { describe, expect, it } from 'vitest';
import { ProduceListing } from '../../src/domain/supply/ProduceListing';
import { ConflictError } from '../../src/shared/errors';
import { listing } from '../fixtures';

describe('ProduceListing model', () => {
  it('reserves quantity and moves to RESERVED', () => {
    const entity = new ProduceListing(listing());
    entity.reserve(100);
    expect(entity.availableQuantityKg).toBe(500);
    expect(entity.data.status).toBe('RESERVED');
  });

  it('moves to EXHAUSTED when all quantity is reserved', () => {
    const entity = new ProduceListing(listing());
    entity.reserve(600);
    expect(entity.availableQuantityKg).toBe(0);
    expect(entity.data.status).toBe('EXHAUSTED');
  });

  it('rejects over reservation', () => {
    const entity = new ProduceListing(listing());
    expect(() => entity.reserve(700)).toThrow(ConflictError);
  });

  it('prevents invalid collection transition', () => {
    const entity = new ProduceListing(listing({ status: 'ACTIVE' }));
    expect(() => entity.collect()).toThrow(ConflictError);
  });
});
