import { ordersCreatedTotal, ordersFailedTotal } from '../../infrastructure/metrics/metrics';

export interface CreateOrderInput {
  buyerId: string;
  lines: Array<{ productId: string; productName: string; quantityKg: number; unitPrice: number }>;
  idempotencyKey: string;
  commissionMonth: number;
}

export interface OrderDto {
  id: string;
  buyerId: string;
  status: 'CONFIRMED';
  totalAmount: number;
  buyerCommission: number;
  sellerCommission: number;
  idempotencyKey: string;
}

export class OrderService {
  private readonly byKey = new Map<string, OrderDto>();

  confirmOrder(input: CreateOrderInput): OrderDto {
    try {
      if (!input.idempotencyKey) throw new Error('Idempotency key is required');
      if (input.lines.length === 0) throw new Error('At least one order line is required');

      const existing = this.byKey.get(input.idempotencyKey);
      if (existing) return existing;

      const subtotal = input.lines.reduce((sum, line) => {
        if (line.quantityKg <= 0 || line.unitPrice <= 0) throw new Error('Order quantities and prices must be positive');
        return sum + line.quantityKg * line.unitPrice;
      }, 0);

      const buyerRate = input.commissionMonth <= 3 ? 0.06 : 0.08;
      const sellerRate = input.commissionMonth <= 3 ? 0 : 0.05;
      const order: OrderDto = {
        id: `order:${input.idempotencyKey}`,
        buyerId: input.buyerId,
        status: 'CONFIRMED',
        totalAmount: Number(subtotal.toFixed(2)),
        buyerCommission: Number((subtotal * buyerRate).toFixed(2)),
        sellerCommission: Number((subtotal * sellerRate).toFixed(2)),
        idempotencyKey: input.idempotencyKey
      };

      this.byKey.set(input.idempotencyKey, order);
      ordersCreatedTotal.inc();
      return order;
    } catch (error) {
      ordersFailedTotal.inc();
      throw error;
    }
  }
}
