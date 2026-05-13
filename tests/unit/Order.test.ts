import { describe, expect, it } from 'vitest';
import { Order } from '../../src/domain/orders/Order';
import { ConflictError } from '../../src/shared/errors';

describe('Order model', () => {
  it('calculates commissions', () => {
    const order = new Order({
      id: 'order-1',
      buyerId: 'buyer-1',
      status: 'CONFIRMED',
      totalAmount: 1000,
      buyerCommissionRate: 0.06,
      sellerCommissionRate: 0.05
    });

    expect(order.calculateBuyerCommission()).toBe(60);
    expect(order.calculateSellerCommission(800)).toBe(40);
  });

  it('allows valid status transitions', () => {
    const order = new Order({
      id: 'order-1',
      buyerId: 'buyer-1',
      status: 'CONFIRMED',
      totalAmount: 1000,
      buyerCommissionRate: 0.06,
      sellerCommissionRate: 0
    });

    order.transitionTo('ALLOCATED');
    expect(order.data.status).toBe('ALLOCATED');
  });

  it('rejects invalid status transitions', () => {
    const order = new Order({
      id: 'order-1',
      buyerId: 'buyer-1',
      status: 'DRAFT',
      totalAmount: 1000,
      buyerCommissionRate: 0.06,
      sellerCommissionRate: 0
    });

    expect(() => order.transitionTo('PAID')).toThrow(ConflictError);
  });
});
