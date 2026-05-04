import { argon2id } from 'hash-wasm';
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

  const hash = await argon2id({
    password,
    salt,
    parallelism: params.parallelism,
    iterations: params.timeCost,
    memorySize: params.memoryCost,
    hashLength: 32,
    outputType: 'binary'
  });

  return globalThis.crypto.subtle.importKey(
    'raw',
    toArrayBuffer(hash),
    'AES-GCM',
    Boolean(options.extractable),
    ['encrypt', 'decrypt']
  );
}
