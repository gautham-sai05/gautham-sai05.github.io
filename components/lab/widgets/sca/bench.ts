import { encryptBlock } from './aes';
import { Cpa, LOCK_GAP, isClear, confidence, type ByteResult } from './cpa';
import { randomSeed } from './rng';
import { SAMPLES, Target } from './simulator';

export const OVERLAY = 30;
export const MAX_TRACES = 20000;

export type CellState = { best: number; rho: number; conf: number; locked: boolean; n: number };

/**
 * The attack bench: a simulated target, the CPA accumulators, the last few
 * traces for display, and per-byte results. Results are evaluated lazily, one
 * byte at a time, so the caller can spread the work across frames.
 */
export class Bench {
  target: Target;
  readonly cpa = new Cpa(SAMPLES);
  history: Float32Array[] = [];
  results: (ByteResult | null)[] = new Array(16).fill(null);
  /** Guess each byte is locked on, or -1. Sticky with hysteresis so it does not flicker. */
  locked: number[] = new Array(16).fill(-1);
  /** First capture's plaintext and the ciphertext the target returned for it. */
  knownPair: { pt: Uint8Array; ct: Uint8Array } | null = null;
  verified = false;
  private rr = 0;

  constructor(key: Uint8Array) {
    this.target = new Target(key, randomSeed());
  }

  get n() {
    return this.cpa.n;
  }

  reset(key?: Uint8Array) {
    this.target = new Target(key ?? this.target.key, randomSeed());
    this.cpa.reset();
    this.history = [];
    this.results.fill(null);
    this.locked.fill(-1);
    this.knownPair = null;
    this.verified = false;
    this.rr = 0;
  }

  capture(count: number, sigma: number) {
    for (let i = 0; i < count && this.cpa.n < MAX_TRACES; i++) {
      const c = this.target.capture(sigma);
      if (!this.knownPair) this.knownPair = { pt: c.pt, ct: this.target.encrypt(c.pt) };
      this.cpa.add(c.pt, c.trace);
      this.history.push(c.trace);
    }
    if (this.history.length > OVERLAY) this.history.splice(0, this.history.length - OVERLAY);
  }

  stale(byte: number) {
    const r = this.results[byte];
    return this.cpa.n >= 3 && (!r || r.n !== this.cpa.n);
  }

  evaluate(byte: number): ByteResult {
    const r = this.cpa.evaluate(byte);
    this.results[byte] = r;
    const held = this.locked[byte];
    if (isClear(r)) this.locked[byte] = r.best;
    else if (held >= 0 && (r.best !== held || (r.bestRho - r.secondRho) * Math.sqrt(r.n) < 0.6 * LOCK_GAP)) this.locked[byte] = -1;
    return r;
  }

  /** Evaluate up to `budget` stale bytes, the preferred one first. Returns how many ran. */
  step(prefer: number, budget: number): number {
    let done = 0;
    if (this.stale(prefer)) {
      this.evaluate(prefer);
      done++;
    }
    for (let tries = 0; tries < 16 && done < budget; tries++) {
      const b = this.rr;
      this.rr = (this.rr + 1) % 16;
      if (b !== prefer && this.stale(b)) {
        this.evaluate(b);
        done++;
      }
    }
    return done;
  }

  allFresh() {
    for (let b = 0; b < 16; b++) if (this.stale(b)) return false;
    return true;
  }

  lockedCount() {
    return this.locked.reduce((a, g) => a + (g >= 0 ? 1 : 0), 0);
  }

  recoveredKey(): Uint8Array {
    return Uint8Array.from(this.results.map((r) => (r ? r.best : 0)));
  }

  /** Once every byte is locked, check the recovered key against the known plaintext/ciphertext pair. */
  tryVerify(): boolean {
    if (this.verified) return true;
    if (!this.knownPair || this.lockedCount() < 16) return false;
    const key = Uint8Array.from(this.locked);
    const ct = encryptBlock(key, this.knownPair.pt);
    this.verified = ct.every((b, i) => b === this.knownPair!.ct[i]);
    return this.verified;
  }

  cells(): CellState[] {
    return this.results.map((r, b) =>
      r
        ? { best: r.best, rho: r.bestRho, conf: confidence(r), locked: this.locked[b] >= 0, n: r.n }
        : { best: -1, rho: 0, conf: 0, locked: false, n: 0 },
    );
  }
}
