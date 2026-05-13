import { ConflictError } from '../../shared/errors';

export type ProduceListingStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'RESERVED'
  | 'COLLECTED'
  | 'EXHAUSTED'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface ProduceListingProps {
  id: string;
  sellerId: string;
  productId: string;
  productName: string;
  grade: string;
  quantityKg: number;
  reservedQuantityKg: number;
  farmGatePricePerKg: number;
  harvestDate: Date;
  collectionWindowStart: Date;
  collectionWindowEnd: Date;
  collectionPoint: string;
  latitude?: number;
  longitude?: number;
  status: ProduceListingStatus;
  supplierComplianceStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  supplierReliabilityScore: number;
  smallholderImpactScore: number;
}

export class ProduceListing {
  private props: ProduceListingProps;

  constructor(props: ProduceListingProps) {
    if (props.quantityKg <= 0) throw new ConflictError('Listing quantity must be greater than zero');
    if (props.reservedQuantityKg < 0) throw new ConflictError('Reserved quantity cannot be negative');
    if (props.reservedQuantityKg > props.quantityKg) throw new ConflictError('Reserved quantity exceeds listing quantity');
    if (props.collectionWindowEnd <= props.collectionWindowStart) throw new ConflictError('Invalid collection window');
    this.props = props;
  }

  get data(): ProduceListingProps {
    return { ...this.props };
  }

  get availableQuantityKg(): number {
    return this.props.quantityKg - this.props.reservedQuantityKg;
  }

  activate(): void {
    if (this.props.status !== 'DRAFT') throw new ConflictError('Only draft listings can be activated');
    this.props.status = 'ACTIVE';
  }

  reserve(quantityKg: number): void {
    if (this.props.status !== 'ACTIVE' && this.props.status !== 'RESERVED') {
      throw new ConflictError('Only active listings can be reserved');
    }
    if (quantityKg <= 0) throw new ConflictError('Reservation quantity must be greater than zero');
    if (quantityKg > this.availableQuantityKg) throw new ConflictError('Insufficient available quantity');
    this.props.reservedQuantityKg += quantityKg;
    this.props.status = this.availableQuantityKg === 0 ? 'EXHAUSTED' : 'RESERVED';
  }

  collect(): void {
    if (this.props.status !== 'RESERVED' && this.props.status !== 'EXHAUSTED') {
      throw new ConflictError('Only reserved listings can be collected');
    }
    this.props.status = 'COLLECTED';
  }

  suspend(): void {
    this.props.status = 'SUSPENDED';
  }

  cancel(): void {
    if (this.props.status === 'COLLECTED') throw new ConflictError('Collected listings cannot be cancelled');
    this.props.status = 'CANCELLED';
  }
}
