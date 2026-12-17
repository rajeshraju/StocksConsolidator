import { parsePortfolio, type Portfolio } from './model';

const ITERATIONS = 600_000;
export const STORAGE_KEY = 'sc.vault';

/** Encrypted form stored in the browser and in encrypted exports. */
export interface Envelope {
  format: 'sc-encrypted';
  iterations: number;
  salt: string;
  iv: string;
  data: string;
}

/** Derived key held in memory only, so a page reload asks for the password again. */
export interface VaultKey {
  key: CryptoKey;
  salt: string;
  iterations: number;
}

const toBase64 = (bytes: Uint8Array) => {
  let text = '';
  for (const b of bytes) text += String.fromCharCode(b);
  return btoa(text);
};
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** Derives an AES-GCM key from a password with PBKDF2-SHA256. */
export async function deriveKey(
  password: string,
  salt = toBase64(crypto.getRandomValues(new Uint8Array(16))),
  iterations = ITERATIONS,
): Promise<VaultKey> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  return { key, salt, iterations };
}

export async function encrypt(portfolio: Portfolio, vault: VaultKey): Promise<Envelope> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    vault.key,
    new TextEncoder().encode(JSON.stringify(portfolio)),
  );
  return {
    format: 'sc-encrypted',
    iterations: vault.iterations,
    salt: vault.salt,
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(data)),
  };
}

export const isEnvelope = (value: unknown): value is Envelope =>
  (value as Envelope | null)?.format === 'sc-encrypted';

/** Decrypts an envelope. Throws when the password is wrong or the data was altered. */
export async function decrypt(envelope: Envelope, password: string): Promise<Portfolio> {
  if (!(envelope.iterations > 0 && envelope.iterations <= 5_000_000)) throw new Error('Invalid encrypted file.');
  const { key } = await deriveKey(password, envelope.salt, envelope.iterations);
  return decryptWith(envelope, key);
}

export async function decryptWith(envelope: Envelope, key: CryptoKey): Promise<Portfolio> {
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(envelope.iv) },
    key,
    fromBase64(envelope.data),
  );
  return parsePortfolio(JSON.parse(new TextDecoder().decode(plain)));
}
