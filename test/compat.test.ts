import type argon2Browser from 'argon2-browser/dist/argon2-bundled.min.js';
import { argon2id as hashWasmArgon2id } from 'hash-wasm';
import { describe, expect, it } from 'vitest';
import { base64ToBytes } from '../src/index';
import vectors from './vectors.json';

type Argon2Browser = typeof argon2Browser;

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let index = 0; index < a.length; index += 1) {
    diff |= (a[index] ?? 0) ^ (b[index] ?? 0);
  }
  return diff === 0;
}

async function hashWithArgon2Browser(
  password: string,
  salt: Uint8Array,
  params: { memoryCost: number; timeCost: number; parallelism: number }
): Promise<Uint8Array> {
  const originalFetch = globalThis.fetch;
  const originalProcess = globalThis.process;
  const originalSelf = globalThis.self;

  try {
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      value: undefined
    });
    Object.defineProperty(globalThis, 'process', {
      configurable: true,
      value: undefined
    });
    Object.defineProperty(globalThis, 'self', {
      configurable: true,
      value: globalThis
    });
    const module = await import('argon2-browser/dist/argon2-bundled.min.js');
    const argon2: Argon2Browser = module.default;
    const result = await argon2.hash({
      pass: password,
      salt,
      time: params.timeCost,
      mem: params.memoryCost,
      parallelism: params.parallelism,
      hashLen: 32,
      type: argon2.ArgonType.Argon2id
    });
    return result.hash;
  } finally {
    Object.defineProperty(globalThis, 'fetch', {
      configurable: true,
      value: originalFetch
    });
    Object.defineProperty(globalThis, 'process', {
      configurable: true,
      value: originalProcess
    });
    Object.defineProperty(globalThis, 'self', {
      configurable: true,
      value: originalSelf
    });
  }
}

describe('Argon2id RFC 9106 cross-implementation parity', () => {
  for (const v of vectors) {
    it(`vector "${v.name}": hash-wasm == argon2-browser`, async () => {
      const salt = base64ToBytes(v.saltB64);
      const a = await hashWasmArgon2id({
        password: v.password,
        salt,
        parallelism: v.kdfParams.parallelism,
        iterations: v.kdfParams.timeCost,
        memorySize: v.kdfParams.memoryCost,
        hashLength: 32,
        outputType: 'binary'
      });
      const b = await hashWithArgon2Browser(v.password, salt, v.kdfParams);
      expect(bytesEqual(a, b)).toBe(true);
    });
  }
});
