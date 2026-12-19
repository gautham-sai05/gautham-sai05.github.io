import type { ByteResult } from './cpa';
import { SEGMENTS } from './simulator';

export type Palette = {
  bg: string;
  grid: string;
  ink: string;
  ink2: string;
  pwr: string;
  sig: string;
  clk: string;
  uart: string;
  font: string;
};

export function readPalette(el: Element, fontEl: Element | null): Palette {
  const cs = getComputedStyle(el);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    bg: v('--scope-bg', '#0b1013'),
    grid: v('--scope-grid', '#1b262c'),
    ink: v('--scope-ink', '#c9d3d6'),
    ink2: v('--scope-ink-2', '#7f8d93'),
    pwr: v('--ch-pwr', '#f7892a'),
    sig: v('--ch-sig', '#ff5a4e'),
    clk: v('--ch-clk', '#c39bd3'),
    uart: v('--ch-uart', '#edd400'),
    font: fontEl ? getComputedStyle(fontEl).fontFamily : 'ui-monospace, monospace',
  };
}

export type Surface = { ctx: CanvasRenderingContext2D; w: number; h: number };

/** Size a canvas backing store to its CSS box times devicePixelRatio. Returns null if not laid out. */
export function prepare(canvas: HTMLCanvasElement | null): Surface | null {
  if (!canvas) return null;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return null;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return { ctx, w, h };
}

const crisp = (x: number) => Math.round(x) + 0.5;

function grid(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, cols: number, rows: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= cols; i++) {
    const x = crisp(x0 + (w * i) / cols);
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + h);
  }
  for (let j = 0; j <= rows; j++) {
    const y = crisp(y0 + (h * j) / rows);
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
  }
  ctx.stroke();
}

function withAlpha(color: string, a: number): string {
  // Colours come from the tokens as #rrggbb; fall back to globalAlpha otherwise.
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export type ScopeView = {
  traces: Float32Array[];
  samples: number;
  yLo: number;
  yHi: number;
  /** 0..1: how much of the newest trace has been swept in. 1 = all. */
  sweep: number;
  /** Sample where the selected byte leaks, once the attack has found it. */
  marker: { at: number; label: string } | null;
};

/** Oscilloscope view: overlaid traces on a 10 × 4 graticule, operation labels along the top. */
export function drawScope(s: Surface, p: Palette, v: ScopeView) {
  const { ctx, w, h } = s;
  const top = 16;
  const ph = h - top;
  grid(ctx, 0, top, w, ph - 1, 10, 4, p.grid);

  ctx.font = `10px ${p.font}`;
  ctx.textBaseline = 'middle';
  for (const seg of SEGMENTS) {
    if (!seg.short) continue;
    const x0 = (seg.start / v.samples) * w;
    const x1 = (seg.end / v.samples) * w;
    ctx.strokeStyle = withAlpha(p.ink2, 0.5);
    ctx.beginPath();
    ctx.moveTo(crisp(x0), 2);
    ctx.lineTo(crisp(x0), top - 2);
    ctx.stroke();
    const label = seg.short;
    const tw = ctx.measureText(label).width;
    if (tw + 8 < x1 - x0) {
      ctx.fillStyle = p.ink2;
      ctx.fillText(label, x0 + 4, top / 2);
    }
  }

  const yOf = (val: number) => top + 4 + (1 - (val - v.yLo) / (v.yHi - v.yLo)) * (ph - 8);
  const xOf = (i: number) => (i / (v.samples - 1)) * w;
  const n = v.traces.length;
  ctx.lineJoin = 'round';
  for (let k = 0; k < n; k++) {
    const t = v.traces[k];
    const newest = k === n - 1;
    const last = newest ? Math.max(1, Math.floor(v.sweep * (v.samples - 1))) : v.samples - 1;
    ctx.strokeStyle = newest ? p.pwr : withAlpha(p.pwr, 0.1 + 0.25 * (k / Math.max(1, n - 1)));
    ctx.lineWidth = newest ? 1.25 : 1;
    ctx.beginPath();
    ctx.moveTo(xOf(0), yOf(t[0]));
    for (let i = 1; i <= last; i++) ctx.lineTo(xOf(i), yOf(t[i]));
    ctx.stroke();
    if (newest && v.sweep < 1) {
      const x = crisp(xOf(last));
      ctx.strokeStyle = p.sig;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
  }

  if (v.marker) {
    const x = crisp(xOf(v.marker.at));
    ctx.strokeStyle = p.clk;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `bold 10px ${p.font}`;
    const tw = ctx.measureText(v.marker.label).width + 8;
    const bx = Math.min(w - tw, Math.max(0, x + 3));
    ctx.fillStyle = p.clk;
    ctx.fillRect(bx, top + 2, tw, 14);
    ctx.fillStyle = '#000';
    ctx.fillText(v.marker.label, bx + 4, top + 9);
  }
}

export type BarsView = {
  result: ByteResult | null;
  /** True key byte, drawn only once the visitor has revealed it. */
  truth: number | null;
};

const PAD_L = 30;
const PAD_B = 16;

function yAxis(ctx: CanvasRenderingContext2D, p: Palette, x0: number, y0: number, w: number, h: number, max: number, symmetric: boolean) {
  const step = max > 0.6 ? 0.2 : max > 0.3 ? 0.1 : 0.05;
  ctx.font = `10px ${p.font}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'right';
  ctx.lineWidth = 1;
  const lo = symmetric ? -max : 0;
  for (let val = Math.ceil(lo / step) * step; val <= max + 1e-9; val += step) {
    const y = crisp(y0 + (1 - (val - lo) / (max - lo)) * h);
    ctx.strokeStyle = p.grid;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
    ctx.stroke();
    ctx.fillStyle = p.ink2;
    const txt = Math.abs(val) < 1e-9 ? '0' : val.toFixed(step < 0.1 ? 2 : 1).replace(/^(-?)0\./, '$1.');
    ctx.fillText(txt, x0 - 5, y);
  }
  ctx.textAlign = 'left';
}

const niceMax = (m: number) => Math.min(1, Math.max(0.2, Math.ceil((m * 1.18) / 0.05) * 0.05));

/** max |ρ| for each of the 256 key guesses. */
export function drawBars(s: Surface, p: Palette, v: BarsView) {
  const { ctx, w, h } = s;
  const x0 = PAD_L;
  const pw = w - PAD_L - 4;
  const y0 = 8;
  const ph = h - y0 - PAD_B;
  const r = v.result;
  const max = niceMax(r && r.n > 2 ? r.bestRho : 0);
  yAxis(ctx, p, x0, y0, pw, ph, max, false);

  ctx.font = `10px ${p.font}`;
  ctx.fillStyle = p.ink2;
  ctx.textBaseline = 'alphabetic';
  for (const g of [0x00, 0x40, 0x80, 0xc0, 0xff]) {
    const x = x0 + ((g + 0.5) / 256) * pw;
    const label = g.toString(16).toUpperCase().padStart(2, '0');
    const tw = ctx.measureText(label).width;
    ctx.fillText(label, Math.min(w - tw - 1, Math.max(x0, x - tw / 2)), h - 3);
  }

  if (!r || r.n < 3) {
    ctx.fillStyle = p.ink2;
    ctx.textAlign = 'center';
    ctx.fillText('needs at least 3 traces', x0 + pw / 2, y0 + ph / 2);
    ctx.textAlign = 'left';
    return;
  }

  const bw = pw / 256;
  const yOf = (val: number) => y0 + (1 - val / max) * ph;
  ctx.fillStyle = withAlpha(p.ink2, 0.75);
  for (let k = 0; k < 256; k++) {
    if (k === r.best) continue;
    const y = yOf(r.maxAbs[k]);
    ctx.fillRect(x0 + k * bw, y, Math.max(1, bw - (bw > 2.5 ? 1 : 0)), y0 + ph - y);
  }
  const by = yOf(r.bestRho);
  const bx = x0 + r.best * bw;
  ctx.fillStyle = p.pwr;
  ctx.fillRect(bx - (bw < 2 ? 0.5 : 0), by, Math.max(2, bw), y0 + ph - by);

  // Noise floor: |ρ| from uncorrelated data rarely exceeds about 4/√n.
  const floor = 4 / Math.sqrt(r.n);
  if (floor < max) {
    const y = crisp(yOf(floor));
    ctx.strokeStyle = withAlpha(p.ink, 0.55);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + pw, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = p.ink2;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'right';
    ctx.fillText('4/√n', x0 + pw - 2, y - 2);
    ctx.textAlign = 'left';
  }

  ctx.font = `bold 10px ${p.font}`;
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = p.pwr;
  const label = `0x${r.best.toString(16).toUpperCase().padStart(2, '0')}`;
  const tw = ctx.measureText(label).width;
  ctx.fillText(label, Math.min(x0 + pw - tw, Math.max(x0, bx + bw / 2 - tw / 2)), Math.max(y0 + 10, by - 3));

  if (v.truth !== null) {
    const tx = x0 + (v.truth + 0.5) * bw;
    const ty = y0 + ph;
    ctx.fillStyle = p.uart;
    ctx.beginPath();
    ctx.moveTo(tx, ty - 6);
    ctx.lineTo(tx - 4, ty + 1);
    ctx.lineTo(tx + 4, ty + 1);
    ctx.closePath();
    ctx.fill();
  }
}

/** Signed ρ over time for the best guess, against the envelope of all other guesses. */
export function drawTime(s: Surface, p: Palette, r: ByteResult | null, samples: number) {
  const { ctx, w, h } = s;
  const x0 = PAD_L;
  const pw = w - PAD_L - 4;
  const y0 = 8;
  const ph = h - y0 - PAD_B;
  let m = 0;
  if (r && r.n > 2) for (let i = 0; i < samples; i++) m = Math.max(m, Math.abs(r.bestTrace[i]), r.otherEnvelope[i]);
  const max = niceMax(m);
  yAxis(ctx, p, x0, y0, pw, ph, max, true);

  ctx.font = `10px ${p.font}`;
  ctx.fillStyle = p.ink2;
  ctx.textBaseline = 'alphabetic';
  for (const t of [0, 100, 200, samples]) {
    const x = x0 + (t / samples) * pw;
    const label = String(t);
    const tw = ctx.measureText(label).width;
    ctx.fillText(label, Math.min(w - tw - 1, Math.max(x0, x - tw / 2)), h - 3);
  }

  if (!r || r.n < 3) return;
  const xOf = (i: number) => x0 + (i / (samples - 1)) * pw;
  const yOf = (val: number) => y0 + (1 - (val + max) / (2 * max)) * ph;

  ctx.fillStyle = withAlpha(p.ink2, 0.35);
  ctx.beginPath();
  ctx.moveTo(xOf(0), yOf(r.otherEnvelope[0]));
  for (let i = 1; i < samples; i++) ctx.lineTo(xOf(i), yOf(r.otherEnvelope[i]));
  for (let i = samples - 1; i >= 0; i--) ctx.lineTo(xOf(i), yOf(-r.otherEnvelope[i]));
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = p.pwr;
  ctx.lineWidth = 1.25;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(xOf(0), yOf(r.bestTrace[0]));
  for (let i = 1; i < samples; i++) ctx.lineTo(xOf(i), yOf(r.bestTrace[i]));
  ctx.stroke();

  const at = r.peakAt[r.best];
  ctx.fillStyle = p.ink;
  ctx.font = `10px ${p.font}`;
  ctx.textBaseline = 'top';
  const label = `peak s=${at}`;
  const tw = ctx.measureText(label).width;
  const px = xOf(at);
  ctx.fillText(label, Math.min(x0 + pw - tw, Math.max(x0 + 2, px + 5)), y0 + 1);
}
