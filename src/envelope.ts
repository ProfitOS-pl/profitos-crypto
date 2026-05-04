import { base64ToBytes } from './base64';
import { ALGORITHM, canonicalEnvelope, CRYPTO_VERSION, FormatError, KDF } from './format';
import type { Argon2Params, EncryptedEnvelope } from './types';

const TOP_LEVEL_KEYS = ['v', 'alg', 'kdf', 'kdfParams', 'salt', 'iv', 'ct', 'aad', 'keyVersion'] as const;
const KDF_PARAM_KEYS = ['memoryCost', 'timeCost', 'parallelism'] as const;

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function ensureKnownKeys(value: JsonObject, allowed: readonly string[]): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) {
      throw new FormatError('UNKNOWN_FIELD', `Unknown field: ${key}`);
    }
  }
}

function requireField<T extends JsonObject>(value: T, field: string): unknown {
  if (!(field in value)) {
    throw new FormatError('MISSING_FIELD', `Missing field: ${field}`);
  }
  return value[field];
}

function requireString(value: JsonObject, field: string): string {
  const fieldValue = requireField(value, field);
  if (typeof fieldValue !== 'string') {
    throw new FormatError('MISSING_FIELD', `Field ${field} must be a string`);
  }
  return fieldValue;
}

function requirePositiveInteger(value: JsonObject, field: string): number {
  const fieldValue = requireField(value, field);
  if (!Number.isInteger(fieldValue) || Number(fieldValue) <= 0) {
    throw new FormatError('MISSING_FIELD', `Field ${field} must be a positive integer`);
  }
  return Number(fieldValue);
}

function validateB64Length(value: string, expectedLength: number | { min: number }, field: string): void {
  const decoded = base64ToBytes(value);
  if (typeof expectedLength === 'number') {
    if (decoded.length !== expectedLength) {
      throw new FormatError('BAD_LENGTH', `Field ${field} has invalid byte length`);
    }
    return;
  }
  if (decoded.length < expectedLength.min) {
    throw new FormatError('BAD_LENGTH', `Field ${field} has invalid byte length`);
  }
}

function parseKdfParams(value: unknown): Argon2Params {
  if (!isObject(value)) {
    throw new FormatError('MISSING_FIELD', 'kdfParams must be an object');
  }
  ensureKnownKeys(value, KDF_PARAM_KEYS);
  return {
    memoryCost: requirePositiveInteger(value, 'memoryCost'),
    timeCost: requirePositiveInteger(value, 'timeCost'),
    parallelism: requirePositiveInteger(value, 'parallelism')
  };
}

export function serializeEncryptedCost(env: EncryptedEnvelope): string {
  return JSON.stringify(canonicalEnvelope(env));
}

export function parseEncryptedCost(s: string): EncryptedEnvelope {
  let parsed: unknown;
  try {
    parsed = JSON.parse(s);
  } catch {
    throw new FormatError('MISSING_FIELD', 'Envelope must be valid JSON');
  }

  if (!isObject(parsed)) {
    throw new FormatError('MISSING_FIELD', 'Envelope must be an object');
  }

  ensureKnownKeys(parsed, TOP_LEVEL_KEYS);
  for (const key of TOP_LEVEL_KEYS) {
    requireField(parsed, key);
  }

  if (parsed.v !== CRYPTO_VERSION) {
    throw new FormatError('UNSUPPORTED_VERSION', 'Unsupported crypto version');
  }
  if (parsed.alg !== ALGORITHM) {
    throw new FormatError('INVALID_ALG', 'Invalid encryption algorithm');
  }
  if (parsed.kdf !== KDF) {
    throw new FormatError('INVALID_ALG', 'Invalid key derivation function');
  }

  const kdfParams = parseKdfParams(parsed.kdfParams);
  const salt = requireString(parsed, 'salt');
  const iv = requireString(parsed, 'iv');
  const ct = requireString(parsed, 'ct');
  const aad = requireString(parsed, 'aad');
  const keyVersion = requirePositiveInteger(parsed, 'keyVersion');

  if (aad.length === 0) {
    throw new FormatError('MISSING_FIELD', 'aad must not be empty');
  }
  validateB64Length(salt, 16, 'salt');
  validateB64Length(iv, 12, 'iv');
  validateB64Length(ct, { min: 17 }, 'ct');

  return {
    v: CRYPTO_VERSION,
    alg: ALGORITHM,
    kdf: KDF,
    kdfParams,
    salt,
    iv,
    ct,
    aad,
    keyVersion
  };
}
