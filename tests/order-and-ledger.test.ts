import { OrderService } from '../src/application/orders/order-service';
import { LedgerService } from '../src/application/payments/ledger-service';

describe('OrderService', () => {
  it('calculates launch commissions and is idempotent', () => {
    const service = new OrderService();
    const input = {
      buyerId: 'buyer1',
      idempotencyKey: 'idem-12345',
      commissionMonth: 1,
      lines: [{ productId: 'tomato', productName: 'Tomatoes', quantityKg: 100, unitPrice: 10 }]
    };

    const first = service.confirmOrder(input);
    const second = service.confirmOrder(input);

    expect(first).toEqual(second);
    expect(first.buyerCommission).toBe(60);
    expect(first.sellerCommission).toBe(0);
  });
});

describe('LedgerService', () => {
  it('enforces double-entry account separation', () => {
    const service = new LedgerService();

    expect(() =>
      service.post({
        transactionId: 't1',
        idempotencyKey: 'k1',
        debitAccountId: 'cash',
        creditAccountId: 'cash',
        amount: 100
      })
    ).toThrow();

    expect(service.post({
      transactionId: 't1',
      idempotencyKey: 'k2',
      debitAccountId: 'cash',
      creditAccountId: 'revenue',
      amount: 100
    })).toHaveProperty('amount', 100);
  });
});
