import type { Argon2Params, EncryptedEnvelope } from './types';

export const CRYPTO_VERSION = 1 as const;
export const ALGORITHM = 'AES-256-GCM' as const;
export const KDF = 'argon2id' as const;

export type FormatErrorCode =
  | 'UNSUPPORTED_VERSION'
  | 'INVALID_ALG'
  | 'BAD_BASE64'
  | 'BAD_LENGTH'
  | 'MISSING_FIELD'
  | 'UNKNOWN_FIELD';

export class FormatError extends Error {
  readonly code: FormatErrorCode;

  constructor(code: FormatErrorCode, message: string) {
    super(message);
    this.name = 'FormatError';
    this.code = code;
  }
}

export function canonicalEnvelope(env: EncryptedEnvelope): EncryptedEnvelope {
  const kdfParams: Argon2Params = {
    memoryCost: env.kdfParams.memoryCost,
    timeCost: env.kdfParams.timeCost,
    parallelism: env.kdfParams.parallelism
  };

  return {
    v: env.v,
    alg: env.alg,
    kdf: env.kdf,
    kdfParams,
    salt: env.salt,
    iv: env.iv,
    ct: env.ct,
    aad: env.aad,
    keyVersion: env.keyVersion
  };
}
