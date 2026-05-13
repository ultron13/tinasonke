import { describe, expect, it } from 'vitest';
import { ContactPolicyScanner } from '../../src/application/whatsapp/ContactPolicyScanner';

describe('ContactPolicyScanner', () => {
  it('masks direct contact and off-platform payment language', () => {
    const scanner = new ContactPolicyScanner();
    const result = scanner.scan('Call me on +27821234567 and pay me direct by bank');

    expect(result.allowed).toBe(false);
    expect(result.sanitizedText).toContain('[masked-contact]');
    expect(result.violations.length).toBeGreaterThanOrEqual(2);
  });
});
