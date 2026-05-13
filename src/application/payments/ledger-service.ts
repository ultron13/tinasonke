import { ledgerPostings } from '../../infrastructure/metrics/metrics';

export interface LedgerEntryInput {
  transactionId: string;
  idempotencyKey: string;
  debitAccountId: string;
  creditAccountId: string;
  amount: number;
}

export class LedgerService {
  private readonly keys = new Set<string>();

  post(input: LedgerEntryInput): LedgerEntryInput {
    if (!input.idempotencyKey) throw new Error('Idempotency key is required');
    if (input.debitAccountId === input.creditAccountId) throw new Error('Debit and credit accounts must differ');
    if (input.amount <= 0) throw new Error('Ledger amount must be positive');
    if (this.keys.has(input.idempotencyKey)) return input;

    this.keys.add(input.idempotencyKey);
    ledgerPostings.inc();
    return input;
  }
}
