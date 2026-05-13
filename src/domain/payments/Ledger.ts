import { ConflictError } from '../../shared/errors';

export interface LedgerAccount {
  id: string;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'REVENUE' | 'EXPENSE' | 'EQUITY';
}

export interface LedgerEntry {
  id: string;
  transactionId: string;
  debitAccountId: string;
  creditAccountId: string;
  amount: number;
  currency: 'ZAR';
  memo: string;
  idempotencyKey: string;
  status: 'POSTED' | 'VOIDED';
}

export class LedgerPosting {
  constructor(public readonly entry: LedgerEntry) {
    if (entry.debitAccountId === entry.creditAccountId) {
      throw new ConflictError('Debit and credit accounts must differ');
    }
    if (entry.amount <= 0) {
      throw new ConflictError('Ledger amount must be greater than zero');
    }
    if (!entry.idempotencyKey) {
      throw new ConflictError('Ledger idempotency key is required');
    }
  }
}
