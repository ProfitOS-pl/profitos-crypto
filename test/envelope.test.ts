import { describe, expect, test } from 'vitest';
import { base64ToBytes, bytesToBase64, parseEncryptedCost, serializeEncryptedCost } from '../src/index';

const validEnvelope = {
  v: 1,
  alg: 'AES-256-GCM',
  kdf: 'argon2id',
  kdfParams: { memoryCost: 65536, timeCost: 3, parallelism: 1 },
  salt: 'AQIDBAUGBwgJCgsMDQ4PEA==',
  iv: 'AQIDBAUGBwgJCgsM',
  ct: 'AQIDBAUGBwgJCgsMDQ4PEBES',
  aad: 'profitos:test:v1:1',
  keyVersion: 1
} as const;

function expectFormatCode(fn: () => unknown, code: string): void {
  expect(fn).toThrow(expect.objectContaining({ code }) as Error);
}

describe('encrypted envelope format', () => {
  test('serializes canonical JSON in the public key order', () => {
    expect(serializeEncryptedCost(validEnvelope)).toBe(
      '{"v":1,"alg":"AES-256-GCM","kdf":"argon2id","kdfParams":{"memoryCost":65536,"timeCost":3,"parallelism":1},"salt":"AQIDBAUGBwgJCgsMDQ4PEA==","iv":"AQIDBAUGBwgJCgsM","ct":"AQIDBAUGBwgJCgsMDQ4PEBES","aad":"profitos:test:v1:1","keyVersion":1}'
    );
  });

  test('rejects unknown top-level fields', () => {
    const json = '{"v":1,"alg":"AES-256-GCM","kdf":"argon2id","kdfParams":{"memoryCost":65536,"timeCost":3,"parallelism":1},"salt":"AQIDBAUGBwgJCgsMDQ4PEA==","iv":"AQIDBAUGBwgJCgsM","ct":"AQIDBAUGBwgJCgsMDQ4PEBES","aad":"profitos:test:v1:1","keyVersion":1,"extra":true}';
    expectFormatCode(() => parseEncryptedCost(json), 'UNKNOWN_FIELD');
  });

  test('rejects invalid base64 lengths', () => {
    const json = serializeEncryptedCost({ ...validEnvelope, iv: 'AQID' });
    expectFormatCode(() => parseEncryptedCost(json), 'BAD_LENGTH');
  });

  test('round-trips base64 helpers and rejects bad base64', () => {
    expect(bytesToBase64(new Uint8Array([1, 2, 3, 4]))).toBe('AQIDBA==');
    expect([...base64ToBytes('AQIDBA==')]).toEqual([1, 2, 3, 4]);
    expectFormatCode(() => base64ToBytes(''), 'BAD_BASE64');
    expectFormatCode(() => base64ToBytes('not base64'), 'BAD_BASE64');
  });

  test('rejects every strict envelope format violation', () => {
    const cases = [
      ['not-json', 'MISSING_FIELD'],
      ['[]', 'MISSING_FIELD'],
      [JSON.stringify({ ...validEnvelope, v: 2 }), 'UNSUPPORTED_VERSION'],
      [JSON.stringify({ ...validEnvelope, alg: 'AES-CBC' }), 'INVALID_ALG'],
      [JSON.stringify({ ...validEnvelope, kdf: 'pbkdf2' }), 'INVALID_ALG'],
      [JSON.stringify({ ...validEnvelope, aad: '' }), 'MISSING_FIELD'],
      [JSON.stringify({ ...validEnvelope, salt: 'AQID' }), 'BAD_LENGTH'],
      [JSON.stringify({ ...validEnvelope, ct: 'AQIDBA==' }), 'BAD_LENGTH'],
      [JSON.stringify({ ...validEnvelope, kdfParams: null }), 'MISSING_FIELD'],
      [JSON.stringify({ ...validEnvelope, kdfParams: { ...validEnvelope.kdfParams, lanes: 1 } }), 'UNKNOWN_FIELD'],
      [JSON.stringify({ ...validEnvelope, kdfParams: { ...validEnvelope.kdfParams, memoryCost: 0 } }), 'MISSING_FIELD'],
      [JSON.stringify({ ...validEnvelope, keyVersion: 0 }), 'MISSING_FIELD'],
      [JSON.stringify({ ...validEnvelope, salt: '%%%%' }), 'BAD_BASE64']
    ] as const;

    for (const [json, code] of cases) {
      expectFormatCode(() => parseEncryptedCost(json), code);
    }
  });

  test('rejects missing fields and wrong string types', () => {
    const withoutAad = { ...validEnvelope } as Record<string, unknown>;
    delete withoutAad.aad;
    expectFormatCode(() => parseEncryptedCost(JSON.stringify(withoutAad)), 'MISSING_FIELD');
    expectFormatCode(() => parseEncryptedCost(JSON.stringify({ ...validEnvelope, salt: 123 })), 'MISSING_FIELD');
  });
});
