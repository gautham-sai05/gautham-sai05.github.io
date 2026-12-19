import { HW, SBOX } from './aes';

/**
 * Correlation power analysis on the first-round S-box output.
 *
 * Accumulation is incremental and cheap: per capture we add the trace into a
 * running sum selected by each plaintext byte value, A[b][p][s] += t[s], and
 * keep Σt and Σt² per sample. The hypothesis for guess k is h_k(p) = HW(S(p ^ k)),
 * so the cross term needed by Pearson's ρ is
 *
 *   Σ_traces h_k · t[s] = Σ_p HW(S(p ^ k)) · A[b][p][s],
 *
 * an XOR convolution over p. A fast Walsh-Hadamard transform evaluates it for
 * all 256 guesses and every sample in 2·8·256·S operations, independent of the
 * number of traces. The result is identical to correlating trace by trace.
 */

const G = 256;

/** f(p) = HW(S(p)), its square, and the Walsh-Hadamard transform of f. */
const F = new Float64Array(G);
const F2 = new Float64Array(G);
for (let p = 0; p < G; p++) {
  F[p] = HW[SBOX[p]];
  F2[p] = F[p] * F[p];
}
const F_HAT = (() => {
  const x = F.slice();
  for (let len = 1; len < G; len <<= 1) {
    for (let i = 0; i < G; i += len << 1) {
      for (let j = i; j < i + len; j++) {
        const a = x[j];
        const b = x[j + len];
        x[j] = a + b;
        x[j + len] = a - b;
      }
    }
  }
  return x;
})();

/** In-place FWHT over the 256 rows of a row-major [256][S] buffer. */
function fwhtRows(x: Float64Array, S: number) {
  for (let len = 1; len < G; len <<= 1) {
    for (let i = 0; i < G; i += len << 1) {
      for (let j = i; j < i + len; j++) {
        const ra = j * S;
        const rb = (j + len) * S;
        for (let s = 0; s < S; s++) {
          const a = x[ra + s];
          const b = x[rb + s];
          x[ra + s] = a + b;
          x[rb + s] = a - b;
        }
      }
    }
  }
}

export type ByteResult = {
  byte: number;
  n: number;
  /** max over samples of |ρ| for each guess */
  maxAbs: Float32Array;
  /** sample index of that maximum, per guess */
  peakAt: Int16Array;
  best: number;
  second: number;
  bestRho: number;
  secondRho: number;
  /** signed ρ over time for the best guess */
  bestTrace: Float32Array;
  /** max |ρ| over time across every other guess */
  otherEnvelope: Float32Array;
};

export class Cpa {
  readonly S: number;
  readonly nBytes: number;
  n = 0;
  private sumT: Float64Array;
  private sumT2: Float64Array;
  private A: Float64Array;
  private C: Float64Array;
  private scratch: Float64Array;

  constructor(samples: number, nBytes = 16) {
    this.S = samples;
    this.nBytes = nBytes;
    this.sumT = new Float64Array(samples);
    this.sumT2 = new Float64Array(samples);
    this.A = new Float64Array(nBytes * G * samples);
    this.C = new Float64Array(nBytes * G);
    this.scratch = new Float64Array(G * samples);
  }

  reset() {
    this.n = 0;
    this.sumT.fill(0);
    this.sumT2.fill(0);
    this.A.fill(0);
    this.C.fill(0);
  }

  add(pt: Uint8Array, trace: ArrayLike<number>) {
    const S = this.S;
    const { sumT, sumT2, A, C } = this;
    for (let s = 0; s < S; s++) {
      const v = trace[s];
      sumT[s] += v;
      sumT2[s] += v * v;
    }
    for (let b = 0; b < this.nBytes; b++) {
      const p = pt[b];
      C[b * G + p] += 1;
      const off = (b * G + p) * S;
      for (let s = 0; s < S; s++) A[off + s] += trace[s];
    }
    this.n++;
  }

  evaluate(byte: number): ByteResult {
    const S = this.S;
    const n = this.n;
    const x = this.scratch;
    x.set(this.A.subarray(byte * G * S, (byte + 1) * G * S));
    fwhtRows(x, S);
    for (let k = 0; k < G; k++) {
      const f = F_HAT[k] / G;
      const r = k * S;
      for (let s = 0; s < S; s++) x[r + s] *= f;
    }
    fwhtRows(x, S); // x[k][s] = Σ h_k · t[s]

    const C = this.C.subarray(byte * G, (byte + 1) * G);
    const sumH = new Float64Array(G);
    const sumH2 = new Float64Array(G);
    for (let p = 0; p < G; p++) {
      const c = C[p];
      if (!c) continue;
      for (let k = 0; k < G; k++) {
        const q = p ^ k;
        sumH[k] += c * F[q];
        sumH2[k] += c * F2[q];
      }
    }

    const denT = new Float64Array(S);
    for (let s = 0; s < S; s++) {
      const d = n * this.sumT2[s] - this.sumT[s] * this.sumT[s];
      denT[s] = d > 0 ? Math.sqrt(d) : 0;
    }

    const maxAbs = new Float32Array(G);
    const peakAt = new Int16Array(G);
    // Per-sample top two |ρ| to build the envelope of the other guesses.
    const top1 = new Float32Array(S);
    const top1k = new Int16Array(S);
    const top2 = new Float32Array(S);
    for (let k = 0; k < G; k++) {
      const dh = n * sumH2[k] - sumH[k] * sumH[k];
      const denH = dh > 0 ? Math.sqrt(dh) : 0;
      const r = k * S;
      let m = 0;
      let mi = 0;
      for (let s = 0; s < S; s++) {
        const den = denH * denT[s];
        const rho = den > 0 ? (n * x[r + s] - sumH[k] * this.sumT[s]) / den : 0;
        x[r + s] = rho;
        const a = rho < 0 ? -rho : rho;
        if (a > m) {
          m = a;
          mi = s;
        }
        if (a > top1[s]) {
          top2[s] = top1[s];
          top1[s] = a;
          top1k[s] = k;
        } else if (a > top2[s]) top2[s] = a;
      }
      maxAbs[k] = m;
      peakAt[k] = mi;
    }

    let best = 0;
    let second = 1;
    for (let k = 0; k < G; k++) if (maxAbs[k] > maxAbs[best]) best = k;
    second = best === 0 ? 1 : 0;
    for (let k = 0; k < G; k++) if (k !== best && maxAbs[k] > maxAbs[second]) second = k;

    const bestTrace = new Float32Array(S);
    const otherEnvelope = new Float32Array(S);
    for (let s = 0; s < S; s++) {
      bestTrace[s] = x[best * S + s];
      otherEnvelope[s] = top1k[s] === best ? top2[s] : top1[s];
    }

    return {
      byte,
      n,
      maxAbs,
      peakAt,
      best,
      second,
      bestRho: maxAbs[best],
      secondRho: maxAbs[second],
      bestTrace,
      otherEnvelope,
    };
  }
}

/**
 * A byte is called once the best guess clearly leads the runner-up: the gap
 * must exceed three standard errors of ρ (about 1/√n) and the ratio must be
 * well above the ghost peaks that wrong guesses produce under this model.
 */
export const LOCK_GAP = 3;
export const LOCK_RATIO = 1.25;
export const LOCK_MIN_TRACES = 12;

export function isClear(r: Pick<ByteResult, 'n' | 'bestRho' | 'secondRho'>): boolean {
  if (r.n < LOCK_MIN_TRACES) return false;
  const gap = r.bestRho - r.secondRho;
  return gap * Math.sqrt(r.n) >= LOCK_GAP && r.bestRho >= LOCK_RATIO * r.secondRho;
}

/** 0..1 confidence for display: how far the lead is towards the lock criterion. */
export function confidence(r: Pick<ByteResult, 'n' | 'bestRho' | 'secondRho'>): number {
  if (r.n < 3 || r.bestRho <= 0) return 0;
  const g = ((r.bestRho - r.secondRho) * Math.sqrt(r.n)) / LOCK_GAP;
  const q = (r.bestRho / Math.max(1e-6, r.secondRho) - 1) / (LOCK_RATIO - 1);
  return Math.max(0, Math.min(1, Math.min(g, q)));
}
