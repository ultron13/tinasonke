import { ProduceListing } from './ProduceListing';

export interface ProduceListingRepository {
  findActiveByProduct(productId: string): Promise<ProduceListing[]>;
  findById(id: string): Promise<ProduceListing | null>;
  save(listing: ProduceListing): Promise<void>;
}
