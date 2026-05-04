import argon2 from 'argon2-browser';
import type { Argon2Params } from './types';

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function validateParams(params: Argon2Params): void {
  if (!Number.isInteger(params.memoryCost) || params.memoryCost <= 0) {
    throw new RangeError('memoryCost must be a positive integer in KiB');
  }
  if (!Number.isInteger(params.timeCost) || params.timeCost <= 0) {
    throw new RangeError('timeCost must be a positive integer');
  }
  if (!Number.isInteger(params.parallelism) || params.parallelism <= 0) {
    throw new RangeError('parallelism must be a positive integer');
  }
}

export async function deriveKey(
  password: string,
  salt: Uint8Array,
  params: Argon2Params,
  options: { extractable?: boolean } = {}
): Promise<CryptoKey> {
  if (salt.length !== 16) {
    throw new RangeError('salt must be exactly 16 bytes');
  }
  validateParams(params);

  const result = await hashArgon2id(password, salt, params);

  return globalThis.crypto.subtle.importKey(
    'raw',
    toArrayBuffer(result.hash),
    'AES-GCM',
    Boolean(options.extractable),
    ['encrypt', 'decrypt']
  );
}

async function hashArgon2id(password: string, salt: Uint8Array, params: Argon2Params): Promise<{ hash: Uint8Array }> {
  if (isNodeRuntimeWithFetch()) {
    const originalFetch = globalThis.fetch;
    try {
      Object.defineProperty(globalThis, 'fetch', {
        configurable: true,
        value: undefined
      });
      return await argon2.hash({
        pass: password,
        salt,
        time: params.timeCost,
        mem: params.memoryCost,
        parallelism: params.parallelism,
        hashLen: 32,
        type: argon2.ArgonType.Argon2id
      });
    } finally {
      Object.defineProperty(globalThis, 'fetch', {
        configurable: true,
        value: originalFetch
      });
    }
  }

  /* v8 ignore next 9 -- browser/runtime-without-fetch path */
  return argon2.hash({
    pass: password,
    salt,
    time: params.timeCost,
    mem: params.memoryCost,
    parallelism: params.parallelism,
    hashLen: 32,
    type: argon2.ArgonType.Argon2id
  });
}

function isNodeRuntimeWithFetch(): boolean {
  return typeof process !== 'undefined'
    && typeof process.versions?.node === 'string'
    && typeof globalThis.fetch === 'function';
}
