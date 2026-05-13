import { describe, expect, it } from 'vitest';
import { PasswordHasher } from '../../src/infrastructure/auth/PasswordHasher';
import { JwtService } from '../../src/infrastructure/auth/JwtService';

describe('Auth services', () => {
  it('hashes and verifies passwords', async () => {
    const hasher = new PasswordHasher();
    const hash = await hasher.hash('Password123!');
    expect(hash).not.toBe('Password123!');
    expect(await hasher.compare('Password123!', hash)).toBe(true);
    expect(await hasher.compare('wrong', hash)).toBe(false);
  });

  it('signs and verifies JWT tokens', () => {
    const jwt = new JwtService();
    const token = jwt.sign({ sub: 'user-1', role: 'OPS', organizationId: 'org-1' });
    const payload = jwt.verify(token);
    expect(payload.sub).toBe('user-1');
    expect(payload.role).toBe('OPS');
  });
});
