export class EmptyPlaintextError extends Error {
  readonly code = 'EMPTY_PLAINTEXT' as const;

  constructor() {
    super('Plaintext must not be empty');
    this.name = 'EmptyPlaintextError';
  }
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export async function encryptCost(
  key: CryptoKey,
  plaintext: string,
  aad: string
): Promise<{ iv: Uint8Array; ct: Uint8Array }> {
  if (plaintext.length === 0) {
    throw new EmptyPlaintextError();
  }
  if (aad.length === 0) {
    throw new TypeError('aad must not be empty');
  }

  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(aad) },
    key,
    encoder.encode(plaintext)
  );

  return { iv, ct: new Uint8Array(ciphertext) };
}

export async function decryptCost(
  key: CryptoKey,
  iv: Uint8Array,
  ct: Uint8Array,
  aad: string
): Promise<string> {
  if (iv.length !== 12) {
    throw new RangeError('iv must be exactly 12 bytes');
  }
  if (ct.length < 17) {
    throw new RangeError('ct must be at least 17 bytes');
  }
  if (aad.length === 0) {
    throw new TypeError('aad must not be empty');
  }

  const plaintext = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), additionalData: encoder.encode(aad) },
    key,
    toArrayBuffer(ct)
  );
  return decoder.decode(plaintext);
}
