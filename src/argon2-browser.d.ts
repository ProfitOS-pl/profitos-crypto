declare module 'argon2-browser/dist/argon2-bundled.min.js' {
  const argon2: {
    ArgonType: {
      Argon2d: 0;
      Argon2i: 1;
      Argon2id: 2;
    };
    hash(options: {
      pass: string;
      salt: Uint8Array;
      time: number;
      mem: number;
      parallelism: number;
      hashLen: number;
      type: number;
    }): Promise<{ hash: Uint8Array }>;
  };

  export default argon2;
}

declare module 'argon2-browser' {
  const argon2: {
    ArgonType: {
      Argon2d: 0;
      Argon2i: 1;
      Argon2id: 2;
    };
    hash(options: {
      pass: string;
      salt: Uint8Array;
      time: number;
      mem: number;
      parallelism: number;
      hashLen: number;
      type: number;
    }): Promise<{ hash: Uint8Array }>;
  };

  export default argon2;
}
