import { Order } from '../../domain/orders/Order';
import { ConflictError } from '../../shared/errors';
import { newId } from '../../shared/id';
import { ordersCreatedTotal } from '../../infrastructure/metrics/metricsRegistry';

export interface OrderRepository {
  findByIdempotencyKey(idempotencyKey: string): Promise<Order | null>;
  save(order: Order): Promise<void>;
}

export class CreateOrderUseCase {
  constructor(private readonly orders: OrderRepository) {}

  async execute(input: {
    buyerId: string;
    demandId?: string;
    totalAmount: number;
    idempotencyKey: string;
  }): Promise<Order> {
    if (!input.idempotencyKey) throw new ConflictError('Idempotency key is required');

    const existing = await this.orders.findByIdempotencyKey(input.idempotencyKey);
    if (existing) return existing;

    const order = new Order({
      id: newId(),
      buyerId: input.buyerId,
      demandId: input.demandId,
      status: 'CONFIRMED',
      totalAmount: input.totalAmount,
      buyerCommissionRate: 0.06,
      sellerCommissionRate: 0,
      idempotencyKey: input.idempotencyKey
    });

    await this.orders.save(order);
    ordersCreatedTotal.inc();
    return order;
  }
}
