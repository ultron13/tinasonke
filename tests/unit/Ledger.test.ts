import { describe, expect, it } from 'vitest';
import { LedgerPosting } from '../../src/domain/payments/Ledger';
import { ConflictError } from '../../src/shared/errors';

describe('LedgerPosting model', () => {
  it('accepts valid double entry posting', () => {
    const posting = new LedgerPosting({
      id: 'entry-1',
      transactionId: 'txn-1',
      debitAccountId: 'cash',
      creditAccountId: 'revenue',
      amount: 100,
      currency: 'ZAR',
      memo: 'commission',
      idempotencyKey: 'ledger-1',
      status: 'POSTED'
    });

    expect(posting.entry.amount).toBe(100);
  });

  it('rejects equal debit and credit accounts', () => {
    expect(
      () =>
        new LedgerPosting({
          id: 'entry-1',
          transactionId: 'txn-1',
          debitAccountId: 'cash',
          creditAccountId: 'cash',
          amount: 100,
          currency: 'ZAR',
          memo: 'bad',
          idempotencyKey: 'ledger-1',
          status: 'POSTED'
        })
    ).toThrow(ConflictError);
  });
});
