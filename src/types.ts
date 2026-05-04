export interface Argon2Params {
  memoryCost: number;
  timeCost: number;
  parallelism: number;
}

export interface EncryptedEnvelope {
  v: 1;
  alg: 'AES-256-GCM';
  kdf: 'argon2id';
  kdfParams: Argon2Params;
  salt: string;
  iv: string;
  ct: string;
  aad: string;
  keyVersion: number;
}
