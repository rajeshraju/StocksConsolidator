import { describe, expect, it } from 'vitest';
import { emptyPortfolio } from './model';
import { decrypt, deriveKey, encrypt } from './vault';

describe('vault', () => {
  it('round-trips and rejects a wrong password', async () => {
    const vault = await deriveKey('correct horse battery', undefined, 1000);
    const envelope = await encrypt(emptyPortfolio(), vault);
    await expect(decrypt(envelope, 'correct horse battery')).resolves.toEqual(emptyPortfolio());
    await expect(decrypt(envelope, 'wrong')).rejects.toThrow();
  });
});
