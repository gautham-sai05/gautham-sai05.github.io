/**
 * AES-128 primitives (FIPS-197). The S-box is generated from its definition
 * (multiplicative inverse in GF(2^8) followed by the affine transform), and
 * the block cipher is used to check a recovered key against a known
 * plaintext/ciphertext pair, the way an attacker would.
 */

function gmul(a: number, b: number): number {
  let p = 0;
  for (let i = 0; i < 8; i++) {
    if (b & 1) p ^= a;
    const hi = a & 0x80;
    a = (a << 1) & 0xff;
    if (hi) a ^= 0x1b;
    b >>= 1;
  }
  return p;
}

function buildSbox(): Uint8Array {
  const inv = new Uint8Array(256);
  for (let a = 1; a < 256; a++) {
    for (let b = 1; b < 256; b++) {
      if (gmul(a, b) === 1) {
        inv[a] = b;
        break;
      }
    }
  }
  const box = new Uint8Array(256);
  const rotl = (x: number, n: number) => ((x << n) | (x >> (8 - n))) & 0xff;
  for (let i = 0; i < 256; i++) {
    const b = inv[i];
    box[i] = b ^ rotl(b, 1) ^ rotl(b, 2) ^ rotl(b, 3) ^ rotl(b, 4) ^ 0x63;
  }
  return box;
}

export const SBOX: Uint8Array = buildSbox();

/** Hamming weight of every byte value. */
export const HW: Uint8Array = (() => {
  const t = new Uint8Array(256);
  for (let i = 0; i < 256; i++) {
    let v = i;
    let c = 0;
    while (v) {
      c += v & 1;
      v >>= 1;
    }
    t[i] = c;
  }
  return t;
})();

/** The leakage model: Hamming weight of the first-round S-box output. */
export const leakModel = (pt: number, k: number) => HW[SBOX[pt ^ k]];

const RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

/** AES-128 key expansion: 11 round keys of 16 bytes. */
export function expandKey(key: Uint8Array): Uint8Array {
  if (key.length !== 16) throw new Error('AES-128 key must be 16 bytes');
  const w = new Uint8Array(176);
  w.set(key);
  for (let i = 16, r = 0; i < 176; i += 4) {
    let t0 = w[i - 4];
    let t1 = w[i - 3];
    let t2 = w[i - 2];
    let t3 = w[i - 1];
    if (i % 16 === 0) {
      const tmp = t0;
      t0 = SBOX[t1] ^ RCON[r++];
      t1 = SBOX[t2];
      t2 = SBOX[t3];
      t3 = SBOX[tmp];
    }
    w[i] = w[i - 16] ^ t0;
    w[i + 1] = w[i - 15] ^ t1;
    w[i + 2] = w[i - 14] ^ t2;
    w[i + 3] = w[i - 13] ^ t3;
  }
  return w;
}

/** Encrypt one 16-byte block with AES-128. */
export function encryptBlock(key: Uint8Array, pt: Uint8Array): Uint8Array {
  const rk = expandKey(key);
  const s = new Uint8Array(16);
  for (let i = 0; i < 16; i++) s[i] = pt[i] ^ rk[i];
  const t = new Uint8Array(16);
  for (let round = 1; round <= 10; round++) {
    // SubBytes + ShiftRows (state is column-major: s[r + 4c]).
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) t[r + 4 * c] = SBOX[s[r + 4 * ((c + r) % 4)]];
    }
    if (round < 10) {
      for (let c = 0; c < 4; c++) {
        const a0 = t[4 * c];
        const a1 = t[4 * c + 1];
        const a2 = t[4 * c + 2];
        const a3 = t[4 * c + 3];
        s[4 * c] = gmul(a0, 2) ^ gmul(a1, 3) ^ a2 ^ a3;
        s[4 * c + 1] = a0 ^ gmul(a1, 2) ^ gmul(a2, 3) ^ a3;
        s[4 * c + 2] = a0 ^ a1 ^ gmul(a2, 2) ^ gmul(a3, 3);
        s[4 * c + 3] = gmul(a0, 3) ^ a1 ^ a2 ^ gmul(a3, 2);
      }
    } else {
      s.set(t);
    }
    for (let i = 0; i < 16; i++) s[i] ^= rk[16 * round + i];
  }
  return s;
}

export const toHex = (b: ArrayLike<number>, sep = '') =>
  Array.from(b, (x) => x.toString(16).toUpperCase().padStart(2, '0')).join(sep);

/** Parse 32 hex digits (spaces, colons and a 0x prefix allowed). Returns null if invalid. */
export function parseKeyHex(input: string): Uint8Array | null {
  const clean = input.replace(/^0x/i, '').replace(/[\s:,-]/g, '');
  if (!/^[0-9a-fA-F]{32}$/.test(clean)) return null;
  const out = new Uint8Array(16);
  for (let i = 0; i < 16; i++) out[i] = parseInt(clean.slice(2 * i, 2 * i + 2), 16);
  return out;
}
