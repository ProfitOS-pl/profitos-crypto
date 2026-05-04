import { describe, expect, test } from 'vitest';
import vectors from './vectors.json';
import { base64ToBytes, decryptCost, deriveKey, encryptCost, parseEncryptedCost, serializeEncryptedCost } from '../src/index';

describe('test vectors interop', () => {
  test('vectors.json contains at least 20 deterministic vectors', () => {
    expect(vectors).toHaveLength(20);
  });

  test.each(vectors)('$name decrypts and parses', async vector => {
    const key = await deriveKey(vector.password, base64ToBytes(vector.saltB64), vector.kdfParams);
    await expect(decryptCost(key, base64ToBytes(vector.ivB64), base64ToBytes(vector.expectedCtB64), vector.aad)).resolves.toBe(vector.plaintext);
    const originalGetRandomValues = crypto.getRandomValues.bind(crypto);
    const vectorIv = base64ToBytes(vector.ivB64);
    Object.defineProperty(globalThis.crypto, 'getRandomValues', {
      configurable: true,
      value: <T extends ArrayBufferView | null>(array: T): T => {
        if (array instanceof Uint8Array && array.length === 12) {
          array.set(vectorIv);
          return array as T;
        }
        return originalGetRandomValues(array);
      }
    });
    try {
      await expect(encryptCost(key, vector.plaintext, vector.aad)).resolves.toMatchObject({ ct: base64ToBytes(vector.expectedCtB64) });
    } finally {
      Object.defineProperty(globalThis.crypto, 'getRandomValues', {
        configurable: true,
        value: originalGetRandomValues
      });
    }

    const parsed = parseEncryptedCost(vector.expectedEnvelopeJson);
    expect(parsed.salt).toBe(vector.saltB64);
    expect(parsed.iv).toBe(vector.ivB64);
    expect(parsed.ct).toBe(vector.expectedCtB64);
    expect(parsed.aad).toBe(vector.aad);
    expect(serializeEncryptedCost(parsed)).toBe(vector.expectedEnvelopeJson);
  });
});
