import { describe, expect, test } from 'vitest';
import { base64ToBytes, deriveKey } from '../src/index';

describe('deriveKey', () => {
  test('derives a non-extractable AES-GCM key by default', async () => {
    const key = await deriveKey('test-password', base64ToBytes('AQIDBAUGBwgJCgsMDQ4PEA=='), {
      memoryCost: 8192,
      timeCost: 1,
      parallelism: 1
    });

    expect(key.type).toBe('secret');
    expect(key.algorithm).toMatchObject({ name: 'AES-GCM', length: 256 });
    await expect(crypto.subtle.exportKey('raw', key)).rejects.toThrow();
  });

  test('supports extractable keys when explicitly requested', async () => {
    const key = await deriveKey('test-password', base64ToBytes('AQIDBAUGBwgJCgsMDQ4PEA=='), {
      memoryCost: 8192,
      timeCost: 1,
      parallelism: 1
    }, { extractable: true });

    const raw = await crypto.subtle.exportKey('raw', key);
    expect(raw.byteLength).toBe(32);
  });

  test('rejects invalid salt and Argon2 parameters', async () => {
    const salt = base64ToBytes('AQIDBAUGBwgJCgsMDQ4PEA==');
    await expect(deriveKey('pw', new Uint8Array(15), { memoryCost: 8192, timeCost: 1, parallelism: 1 })).rejects.toThrow('salt must be exactly 16 bytes');
    await expect(deriveKey('pw', salt, { memoryCost: 0, timeCost: 1, parallelism: 1 })).rejects.toThrow('memoryCost');
    await expect(deriveKey('pw', salt, { memoryCost: 8192, timeCost: 0, parallelism: 1 })).rejects.toThrow('timeCost');
    await expect(deriveKey('pw', salt, { memoryCost: 8192, timeCost: 1, parallelism: 0 })).rejects.toThrow('parallelism');
  });
});
