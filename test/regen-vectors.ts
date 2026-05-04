import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  ALGORITHM,
  CRYPTO_VERSION,
  KDF,
  bytesToBase64,
  decryptCost,
  deriveKey,
  encryptCost,
  serializeEncryptedCost,
  type Argon2Params,
  type EncryptedEnvelope
} from '../src/index';

type VectorSeed = {
  name: string;
  password: string;
  salt: number;
  params: Argon2Params;
  aad: string;
  plaintext: string;
  iv: number;
  keyVersion: number;
};

type TestVector = {
  name: string;
  password: string;
  saltB64: string;
  kdfParams: Argon2Params;
  aad: string;
  plaintext: string;
  ivB64: string;
  expectedCtB64: string;
  expectedEnvelopeJson: string;
};

const PARAMS_FAST: Argon2Params = { memoryCost: 8192, timeCost: 1, parallelism: 1 };
const PARAMS_MEDIUM: Argon2Params = { memoryCost: 65536, timeCost: 3, parallelism: 1 };
const PARAMS_PROFITOS_DEFAULT: Argon2Params = { memoryCost: 131072, timeCost: 4, parallelism: 1 };

const tenBytes = '199.99 PLN';
const hundredBytes = 'x'.repeat(100);
const oneKiB = 'k'.repeat(1024);

const seeds: VectorSeed[] = [
  { name: 'one-byte-fast', password: 'pw-001', salt: 1, params: PARAMS_FAST, aad: 'profitos:test:v1:1', plaintext: '7', iv: 101, keyVersion: 1 },
  { name: 'ten-byte-fast', password: 'pw-002', salt: 2, params: PARAMS_FAST, aad: 'profitos:test:v1:2', plaintext: tenBytes, iv: 102, keyVersion: 1 },
  { name: 'hundred-byte-fast', password: 'pw-003', salt: 3, params: PARAMS_FAST, aad: 'profitos:test:v1:3', plaintext: hundredBytes, iv: 103, keyVersion: 1 },
  { name: 'one-kib-fast', password: 'pw-004', salt: 4, params: PARAMS_FAST, aad: 'profitos:test:v1:4', plaintext: oneKiB, iv: 104, keyVersion: 1 },
  { name: 'special-aad-fast', password: 'pw-005', salt: 5, params: PARAMS_FAST, aad: 'profitos:test:v1:!@#$%^&*()[]{}', plaintext: '123.45', iv: 105, keyVersion: 1 },
  { name: 'polish-aad-fast', password: 'pw-006', salt: 6, params: PARAMS_FAST, aad: 'profitos:test:v1:zażółć-gęślą-jaźń', plaintext: '88.00', iv: 106, keyVersion: 1 },
  { name: 'decimal-comma-fast', password: 'pw-007', salt: 7, params: PARAMS_FAST, aad: 'profitos:test:v1:7', plaintext: '199,99', iv: 107, keyVersion: 1 },
  { name: 'large-number-fast', password: 'pw-008', salt: 8, params: PARAMS_FAST, aad: 'profitos:test:v1:8', plaintext: '1234567890.12', iv: 108, keyVersion: 1 },
  { name: 'negative-fast', password: 'pw-009', salt: 9, params: PARAMS_FAST, aad: 'profitos:test:v1:9', plaintext: '-1.00', iv: 109, keyVersion: 1 },
  { name: 'unicode-plaintext-fast', password: 'pw-010', salt: 10, params: PARAMS_FAST, aad: 'profitos:test:v1:10', plaintext: 'koszt-zażółć-10', iv: 110, keyVersion: 1 },
  { name: 'one-byte-medium', password: 'pw-011', salt: 11, params: PARAMS_MEDIUM, aad: 'profitos:test:v1:11', plaintext: '1', iv: 111, keyVersion: 1 },
  { name: 'ten-byte-medium', password: 'pw-012', salt: 12, params: PARAMS_MEDIUM, aad: 'profitos:test:v1:12', plaintext: tenBytes, iv: 112, keyVersion: 1 },
  { name: 'hundred-byte-medium', password: 'pw-013', salt: 13, params: PARAMS_MEDIUM, aad: 'profitos:test:v1:13', plaintext: hundredBytes, iv: 113, keyVersion: 1 },
  { name: 'symbols-medium', password: 'pw-014', salt: 14, params: PARAMS_MEDIUM, aad: 'profitos:test:v1:14:/sku/ABC-123', plaintext: '0.01', iv: 114, keyVersion: 1 },
  { name: 'key-version-two-medium', password: 'pw-015', salt: 15, params: PARAMS_MEDIUM, aad: 'profitos:test:v2:15', plaintext: '15.15', iv: 115, keyVersion: 2 },
  { name: 'one-byte-default', password: 'pw-016', salt: 16, params: PARAMS_PROFITOS_DEFAULT, aad: 'profitos:test:v1:16', plaintext: '9', iv: 116, keyVersion: 1 },
  { name: 'ten-byte-default', password: 'pw-017', salt: 17, params: PARAMS_PROFITOS_DEFAULT, aad: 'profitos:test:v1:17', plaintext: tenBytes, iv: 117, keyVersion: 1 },
  { name: 'hundred-byte-default', password: 'pw-018', salt: 18, params: PARAMS_PROFITOS_DEFAULT, aad: 'profitos:test:v1:18', plaintext: hundredBytes, iv: 118, keyVersion: 1 },
  { name: 'special-default', password: 'pw-019', salt: 19, params: PARAMS_PROFITOS_DEFAULT, aad: 'profitos:test:v1:19?x=1&y=2', plaintext: '19.99', iv: 119, keyVersion: 1 },
  { name: 'one-kib-default', password: 'pw-020', salt: 20, params: PARAMS_PROFITOS_DEFAULT, aad: 'profitos:test:v1:20', plaintext: oneKiB, iv: 120, keyVersion: 1 }
];

function sequence(length: number, start: number): Uint8Array {
  return Uint8Array.from({ length }, (_, index) => (start + index) % 256);
}

async function withFixedIv<T>(iv: Uint8Array, fn: () => Promise<T>): Promise<T> {
  const originalGetRandomValues = globalThis.crypto.getRandomValues.bind(globalThis.crypto);
  Object.defineProperty(globalThis.crypto, 'getRandomValues', {
    configurable: true,
    value: <A extends ArrayBufferView | null>(array: A): A => {
      if (array instanceof Uint8Array && array.length === iv.length) {
        array.set(iv);
        return array as A;
      }
      return originalGetRandomValues(array);
    }
  });
  try {
    return await fn();
  } finally {
    Object.defineProperty(globalThis.crypto, 'getRandomValues', {
      configurable: true,
      value: originalGetRandomValues
    });
  }
}

async function buildVector(seed: VectorSeed): Promise<TestVector> {
  const salt = sequence(16, seed.salt);
  const iv = sequence(12, seed.iv);
  const key = await deriveKey(seed.password, salt, seed.params);
  const encrypted = await withFixedIv(iv, () => encryptCost(key, seed.plaintext, seed.aad));
  await decryptCost(key, encrypted.iv, encrypted.ct, seed.aad);

  const env: EncryptedEnvelope = {
    v: CRYPTO_VERSION,
    alg: ALGORITHM,
    kdf: KDF,
    kdfParams: seed.params,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(encrypted.iv),
    ct: bytesToBase64(encrypted.ct),
    aad: seed.aad,
    keyVersion: seed.keyVersion
  };

  return {
    name: seed.name,
    password: seed.password,
    saltB64: env.salt,
    kdfParams: seed.params,
    aad: seed.aad,
    plaintext: seed.plaintext,
    ivB64: env.iv,
    expectedCtB64: env.ct,
    expectedEnvelopeJson: serializeEncryptedCost(env)
  };
}

const vectors = await Promise.all(seeds.map(buildVector));
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, 'vectors.json'), `${JSON.stringify(vectors, null, 2)}\n`);
