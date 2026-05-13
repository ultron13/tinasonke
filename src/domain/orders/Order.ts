import { ConflictError } from '../../shared/errors';

export type OrderStatus =
  | 'DRAFT'
  | 'QUOTED'
  | 'CONFIRMED'
  | 'ALLOCATED'
  | 'IN_COLLECTION'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'ACCEPTED'
  | 'INVOICED'
  | 'PAID'
  | 'CLOSED'
  | 'CANCELLED'
  | 'PARTIALLY_FULFILLED'
  | 'DISPUTED'
  | 'REFUNDED';

export interface OrderProps {
  id: string;
  buyerId: string;
  demandId?: string;
  status: OrderStatus;
  totalAmount: number;
  buyerCommissionRate: number;
  sellerCommissionRate: number;
  idempotencyKey?: string;
}

const allowedTransitions: Record<OrderStatus, OrderStatus[]> = {
  DRAFT: ['QUOTED', 'CANCELLED'],
  QUOTED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['ALLOCATED', 'CANCELLED'],
  ALLOCATED: ['IN_COLLECTION', 'PARTIALLY_FULFILLED', 'CANCELLED'],
  IN_COLLECTION: ['IN_TRANSIT', 'PARTIALLY_FULFILLED', 'DISPUTED'],
  IN_TRANSIT: ['DELIVERED', 'DELAYED' as OrderStatus, 'DISPUTED'].filter(Boolean) as OrderStatus[],
  DELIVERED: ['ACCEPTED', 'DISPUTED'],
  ACCEPTED: ['INVOICED'],
  INVOICED: ['PAID'],
  PAID: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
  PARTIALLY_FULFILLED: ['INVOICED', 'DISPUTED'],
  DISPUTED: ['REFUNDED', 'ACCEPTED'],
  REFUNDED: ['CLOSED']
};

export class Order {
  constructor(private props: OrderProps) {
    if (props.totalAmount < 0) throw new ConflictError('Order total cannot be negative');
  }

  get data(): OrderProps {
    return { ...this.props };
  }

  transitionTo(next: OrderStatus): void {
    if (!allowedTransitions[this.props.status]?.includes(next)) {
      throw new ConflictError(`Invalid order transition ${this.props.status} -> ${next}`);
    }
    this.props.status = next;
  }

  calculateBuyerCommission(): number {
    return Number((this.props.totalAmount * this.props.buyerCommissionRate).toFixed(2));
  }

  calculateSellerCommission(grossSellerAmount: number): number {
    return Number((grossSellerAmount * this.props.sellerCommissionRate).toFixed(2));
  }
}
