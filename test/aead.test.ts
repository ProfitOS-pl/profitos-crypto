import { describe, expect, test } from 'vitest';
import { decryptCost, encryptCost } from '../src/index';

async function fixedKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', new Uint8Array(32).fill(7), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

describe('AES-256-GCM cost encryption', () => {
  test('encrypts with a 12 byte IV and decrypts with exact AAD', async () => {
    const key = await fixedKey();
    const encrypted = await encryptCost(key, '199.99', 'profitos:test:v1:zażółć!@#');

    expect(encrypted.iv).toHaveLength(12);
    expect(encrypted.ct.length).toBeGreaterThanOrEqual(17);
    await expect(decryptCost(key, encrypted.iv, encrypted.ct, 'profitos:test:v1:zażółć!@#')).resolves.toBe('199.99');
    await expect(decryptCost(key, encrypted.iv, encrypted.ct, 'profitos:test:v1:2')).rejects.toThrow();
  });

  test('rejects empty plaintext', async () => {
    await expect(encryptCost(await fixedKey(), '', 'profitos:test:v1:empty')).rejects.toMatchObject({ code: 'EMPTY_PLAINTEXT' });
  });

  test('rejects empty AAD and malformed ciphertext inputs', async () => {
    const key = await fixedKey();
    await expect(encryptCost(key, '1.00', '')).rejects.toThrow('aad must not be empty');
    await expect(decryptCost(key, new Uint8Array(11), new Uint8Array(17), 'aad')).rejects.toThrow('iv must be exactly 12 bytes');
    await expect(decryptCost(key, new Uint8Array(12), new Uint8Array(16), 'aad')).rejects.toThrow('ct must be at least 17 bytes');
    await expect(decryptCost(key, new Uint8Array(12), new Uint8Array(17), '')).rejects.toThrow('aad must not be empty');
  });
});
