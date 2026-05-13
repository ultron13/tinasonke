import { LedgerPosting } from '../../domain/payments/Ledger';
import { ledgerPostingsTotal } from '../../infrastructure/metrics/metricsRegistry';

export interface LedgerRepository {
  save(posting: LedgerPosting): Promise<void>;
  findByIdempotencyKey(idempotencyKey: string): Promise<LedgerPosting | null>;
}

export class PostLedgerEntryUseCase {
  constructor(private readonly ledger: LedgerRepository) {}

  async execute(posting: LedgerPosting): Promise<LedgerPosting> {
    const existing = await this.ledger.findByIdempotencyKey(posting.entry.idempotencyKey);
    if (existing) return existing;
    await this.ledger.save(posting);
    ledgerPostingsTotal.inc();
    return posting;
  }
}
