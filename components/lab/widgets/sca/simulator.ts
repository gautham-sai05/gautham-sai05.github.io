import { HW, SBOX, encryptBlock } from './aes';
import { Rng } from './rng';

/**
 * Simulated target: an 8-bit MCU running AES-128, sampled once per clock
 * phase. The only data-dependent component is the Hamming weight of each
 * first-round S-box output, at that byte's SubBytes slot. Everything else
 * (round shape, clock ripple, per-capture offset drift) is the same for every
 * plaintext, so it looks like a real capture but carries no key information.
 */

export const SAMPLES = 300;

/** Sample index at which SubBytes for byte i leaks. */
export const SB_START = 52;
export const SB_SLOT = 8;
export const LEAK_OFFSET = 2;
export const leakSample = (i: number) => SB_START + SB_SLOT * i + LEAK_OFFSET;

/** Labelled segments of the trace, for the scope ruler. */
export const SEGMENTS: { label: string; short: string; start: number; end: number }[] = [
  { label: 'idle', short: '', start: 0, end: 20 },
  { label: 'AddRoundKey', short: 'ARK', start: 20, end: SB_START },
  { label: 'SubBytes, round 1', short: 'SubBytes', start: SB_START, end: SB_START + 16 * SB_SLOT },
  { label: 'ShiftRows', short: 'SR', start: 180, end: 204 },
  { label: 'MixColumns', short: 'MixCol', start: 204, end: 268 },
  { label: 'Round 2', short: 'R2', start: 268, end: SAMPLES },
];

/** Data-independent part of the trace: round envelope plus clock ripple. */
function buildStructure(): Float64Array {
  const s = new Float64Array(SAMPLES);
  for (let t = 0; t < SAMPLES; t++) {
    let base = 2;
    if (t >= 20 && t < SB_START) base = 10 + ((t - 20) % 2 === 0 ? 3 : 0);
    else if (t >= SB_START && t < 180) {
      // One instruction burst per byte: a spike on the clock edge that decays.
      const ph = (t - SB_START) % SB_SLOT;
      base = 12 + [1, 4, 9, 6, 3, 2, 1, 0.5][ph];
    } else if (t >= 180 && t < 204) base = 8 + ((t - 180) % 3 === 0 ? 2 : 0);
    else if (t >= 204 && t < 268) {
      const ph = ((t - 204) % 16) / 16;
      base = 13 + 6 * Math.sin(Math.PI * ph);
    } else if (t >= 268) {
      const ph = (t - 268) % SB_SLOT;
      base = 12 + [1, 4, 9, 6, 3, 2, 1, 0.5][ph];
    }
    // Clock ripple: a period of 4 samples.
    const ripple = 0.9 * Math.sin((2 * Math.PI * t) / 4 + 0.6);
    // Supply droop: slow sag through the computation.
    const droop = t > 20 ? -1.5 * Math.min(1, (t - 20) / 200) : 0;
    s[t] = base + ripple + droop;
  }
  return s;
}

export const STRUCTURE = buildStructure();

/** Leakage gain: trace units per bit of Hamming weight. Noise sigma is in the same units. */
export const LEAK_GAIN = 1;

export type Capture = { pt: Uint8Array; trace: Float32Array };

export class Target {
  readonly key: Uint8Array;
  private rng: Rng;

  constructor(key: Uint8Array, seed: number) {
    this.key = key.slice();
    this.rng = new Rng(seed);
  }

  /** Run one encryption with a random plaintext and record its power trace. */
  capture(noiseSigma: number): Capture {
    const rng = this.rng;
    const pt = rng.bytes(16);
    const trace = new Float32Array(SAMPLES);
    // Per-capture offset drift and a small gain wobble, as from a real front end.
    const offset = 0.4 * rng.gauss();
    for (let t = 0; t < SAMPLES; t++) trace[t] = STRUCTURE[t] + offset + noiseSigma * rng.gauss();
    for (let i = 0; i < 16; i++) {
      const h = HW[SBOX[pt[i] ^ this.key[i]]];
      const at = leakSample(i);
      trace[at] += LEAK_GAIN * h;
      // The bus keeps the value on the next sample, weaker.
      trace[at + 1] += 0.5 * LEAK_GAIN * h;
    }
    return { pt, trace };
  }

  /** Ciphertext for a plaintext: the known pair an attacker uses to confirm a key. */
  encrypt(pt: Uint8Array): Uint8Array {
    return encryptBlock(this.key, pt);
  }
}
