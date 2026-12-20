import type { Board, Trace } from './circuit';

/**
 * Small charges running along the traces. Each one follows its polyline at a
 * steady speed, hops to a trace whose end touches the one it arrived at
 * (preferring the one that leads away from the nearest source), and otherwise
 * respawns next to one of a few source pads. Pads flash on arrival.
 */

type Charge = { t: Trace; s: number; dir: 1 | -1; v: number };
type Flash = { x: number; y: number; at: number };
type End = { t: Trace; x: number; y: number; start: boolean };

export type FlowStyle = { core: string; glow: string; flash: string };

export class Flow {
  private charges: Charge[] = [];
  private flashes: Flash[] = [];
  private grid = new Map<number, End[]>();
  private cell: number;
  private sources: { x: number; y: number; near: End[] }[] = [];
  private long: Trace[];
  private clock = 0;

  constructor(
    private board: Board,
    count: number,
    private rnd: () => number,
  ) {
    const unit = board.rows;
    this.cell = unit * 0.012;
    const lines = board.traces.filter((t) => t.len > 0);
    this.long = lines.filter((t) => t.len > unit * 0.03);
    if (!this.long.length) this.long = lines;
    for (const t of lines) {
      const n = t.pts.length;
      this.add({ t, x: t.pts[0], y: t.pts[1], start: true });
      this.add({ t, x: t.pts[n - 2], y: t.pts[n - 1], start: false });
    }
    // A few sources spread across the busiest part of the board.
    const pool = this.long.length ? this.long : lines;
    for (let i = 0; i < 5 && pool.length; i++) {
      const t = pool[Math.floor(rnd() * pool.length)];
      const x = t.pts[0];
      const y = t.pts[1];
      const near: End[] = [];
      const r = unit * 0.14;
      for (const list of this.grid.values()) for (const e of list) if (Math.hypot(e.x - x, e.y - y) < r) near.push(e);
      if (near.length) this.sources.push({ x, y, near });
    }
    for (let i = 0; i < count; i++) {
      const c = this.spawn();
      if (!c) break;
      c.s = this.rnd() * c.t.len;
      this.charges.push(c);
    }
  }

  private key(x: number, y: number) {
    return Math.floor(x / this.cell) * 100003 + Math.floor(y / this.cell);
  }

  private add(e: End) {
    const k = this.key(e.x, e.y);
    const list = this.grid.get(k);
    if (list) list.push(e);
    else this.grid.set(k, [e]);
  }

  private enter(e: End, v: number): Charge {
    return { t: e.t, s: e.start ? 0 : e.t.len, dir: e.start ? 1 : -1, v };
  }

  private spawn(): Charge | null {
    const v = this.board.rows * (0.09 + this.rnd() * 0.07);
    if (this.sources.length && this.rnd() < 0.7) {
      const src = this.sources[Math.floor(this.rnd() * this.sources.length)];
      return this.enter(src.near[Math.floor(this.rnd() * src.near.length)], v);
    }
    if (!this.long.length) return null;
    const t = this.long[Math.floor(this.rnd() * this.long.length)];
    return this.rnd() < 0.5 ? { t, s: 0, dir: 1, v } : { t, s: t.len, dir: -1, v };
  }

  /** The trace to hop onto at (x, y), leading away from the nearest source. */
  private hop(from: Trace, x: number, y: number, v: number): Charge | null {
    const cx = Math.floor(x / this.cell);
    const cy = Math.floor(y / this.cell);
    let src = { x: this.board.cols / 2, y: this.board.rows / 2 };
    let best = Infinity;
    for (const s of this.sources) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (d < best) {
        best = d;
        src = s;
      }
    }
    let pick: End | null = null;
    let score = -Infinity;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const list = this.grid.get((cx + i) * 100003 + cy + j);
        if (!list) continue;
        for (const e of list) {
          if (e.t === from || Math.hypot(e.x - x, e.y - y) > this.cell * 1.2) continue;
          const n = e.t.pts.length;
          const fx = e.start ? e.t.pts[n - 2] : e.t.pts[0];
          const fy = e.start ? e.t.pts[n - 1] : e.t.pts[1];
          const sc = Math.hypot(fx - src.x, fy - src.y) - Math.hypot(x - src.x, y - src.y) + this.rnd() * this.board.rows * 0.05;
          if (sc > score) {
            score = sc;
            pick = e;
          }
        }
      }
    }
    return pick ? this.enter(pick, v) : null;
  }

  step(dt: number) {
    this.clock += dt;
    for (let i = 0; i < this.charges.length; i++) {
      const c = this.charges[i];
      c.s += c.dir * c.v * dt;
      if (c.s < 0 || c.s > c.t.len) {
        const n = c.t.pts.length;
        const x = c.s < 0 ? c.t.pts[0] : c.t.pts[n - 2];
        const y = c.s < 0 ? c.t.pts[1] : c.t.pts[n - 1];
        this.flashes.push({ x, y, at: this.clock });
        const nx = this.hop(c.t, x, y, c.v) ?? this.spawn();
        if (nx) this.charges[i] = nx;
        else {
          c.dir = c.dir > 0 ? -1 : 1;
          c.s = Math.min(c.t.len, Math.max(0, c.s));
        }
      }
    }
    this.flashes = this.flashes.filter((f) => this.clock - f.at < 0.28);
  }

  draw(
    g: CanvasRenderingContext2D,
    geo: { k: number; dpr: number; w: number; h: number },
    style: FlowStyle,
    widthOf: (t: Trace) => number,
    path: (g: CanvasRenderingContext2D, t: Trace, a: number, b: number) => void,
  ) {
    const { k, dpr } = geo;
    g.clearRect(0, 0, geo.w, geo.h);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const c of this.charges) {
      const w = widthOf(c.t);
      // Tail of about three trace widths, never shorter than a few pixels.
      const tail = Math.max(w * 3, 7 * dpr) / k;
      const a = c.dir > 0 ? Math.max(0, c.s - tail) : c.s;
      const b = c.dir > 0 ? c.s : Math.min(c.t.len, c.s + tail);
      if (b <= a) continue;
      g.beginPath();
      path(g, c.t, a, b);
      g.strokeStyle = style.glow;
      g.lineWidth = w + 3.5 * dpr;
      g.stroke();
      g.strokeStyle = style.core;
      g.lineWidth = Math.max(w, 1.1 * dpr);
      g.stroke();
    }
    for (const f of this.flashes) {
      const q = (this.clock - f.at) / 0.28;
      const r = (2 + 4 * q) * dpr;
      g.globalAlpha = 1 - q;
      g.beginPath();
      g.arc(f.x * k, f.y * k, r, 0, Math.PI * 2);
      g.fillStyle = style.flash;
      g.fill();
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
}
