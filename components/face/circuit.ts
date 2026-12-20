/**
 * Routes a portrait as a PCB: a darkness field from the photo, a contour
 * direction field from its gradients, then traces walked along the contours
 * in 0/45/90 degree runs with a design-rule clearance grid. Pure data, no DOM
 * except the one offscreen canvas used to sample the image.
 */

export type Pad = { x: number; y: number; r: number; kind: 0 | 1; at: number };

export type Trace = {
  /** Vertex pairs in cell units (cell centres). */
  pts: Float32Array;
  /** Cumulative length at each vertex. */
  cum: Float32Array;
  len: number;
  /** Width class 0..2. */
  w: 0 | 1 | 2;
  hot: boolean;
  pads: Pad[];
  t0: number;
  dur: number;
  /** Stroke width in board units, for precomputed geometry. */
  u?: number;
};

export type Board = {
  cols: number;
  rows: number;
  traces: Trace[];
  /** Sparse grid dots in the light areas, x/y pairs. */
  dots: Float32Array;
  face: boolean;
  /** Seconds until the last trace and pad have landed. */
  total: number;
  /** Darkness per cell, for the faint tonal wash. */
  tone: Float32Array;
};

type Field = { cols: number; rows: number; D: Float32Array; ang: Float32Array };

const DX = [1, 1, 0, -1, -1, -1, 0, 1];
const DY = [0, 1, 1, 1, 0, -1, -1, -1];

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxBlur(src: Float32Array, cols: number, rows: number, r: number) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let s = 0;
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx < 0 || xx >= cols) continue;
        s += src[y * cols + xx];
        n++;
      }
      tmp[y * cols + x] = s / n;
    }
  }
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let s = 0;
      let n = 0;
      for (let k = -r; k <= r; k++) {
        const yy = y + k;
        if (yy < 0 || yy >= rows) continue;
        s += tmp[yy * cols + x];
        n++;
      }
      out[y * cols + x] = s / n;
    }
  }
  return out;
}

/** Orientation field from the smoothed structure tensor: stable even where the gradient is weak. */
function orient(L: Float32Array, cols: number, rows: number, fallback: (x: number, y: number) => number) {
  const n = cols * rows;
  const jxx = new Float32Array(n);
  const jyy = new Float32Array(n);
  const jxy = new Float32Array(n);
  const at = (x: number, y: number) => L[Math.min(rows - 1, Math.max(0, y)) * cols + Math.min(cols - 1, Math.max(0, x))];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const gx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const gy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      const i = y * cols + x;
      jxx[i] = gx * gx;
      jyy[i] = gy * gy;
      jxy[i] = gx * gy;
    }
  }
  const sxx = boxBlur(boxBlur(jxx, cols, rows, 2), cols, rows, 2);
  const syy = boxBlur(boxBlur(jyy, cols, rows, 2), cols, rows, 2);
  const sxy = boxBlur(boxBlur(jxy, cols, rows, 2), cols, rows, 2);
  const ang = new Float32Array(n);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const a = sxx[i] - syy[i];
      const b = 2 * sxy[i];
      const energy = Math.sqrt(a * a + b * b);
      const contour = 0.5 * Math.atan2(b, a) + Math.PI / 2;
      // Weak structure: lean on the fallback so flat regions still route coherently.
      const k = Math.min(1, energy / 0.02);
      const f = fallback(x, y);
      const cx = k * Math.cos(2 * contour) + (1 - k) * Math.cos(2 * f);
      const cy = k * Math.sin(2 * contour) + (1 - k) * Math.sin(2 * f);
      ang[i] = 0.5 * Math.atan2(cy, cx);
    }
  }
  return ang;
}

export function fieldFromImage(img: CanvasImageSource & { naturalWidth: number; naturalHeight: number }, cols: number): Field {
  const aspect = Math.min(1.35, Math.max(0.75, img.naturalHeight / img.naturalWidth));
  const rows = Math.round(cols * aspect);
  const c = document.createElement('canvas');
  c.width = cols;
  c.height = rows;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  // Cover-crop to the clamped aspect.
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const want = rows / cols;
  let sw = iw;
  let sh = iw * want;
  if (sh > ih) {
    sh = ih;
    sw = ih / want;
  }
  g.fillStyle = '#fff';
  g.fillRect(0, 0, cols, rows);
  g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, cols, rows);
  const px = g.getImageData(0, 0, cols, rows).data;
  const n = cols * rows;
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = px[i * 4 + 3] / 255;
    const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
    lum[i] = l * a + (1 - a);
  }
  // Contrast stretch between the 2nd and 98th percentiles.
  const sorted = Float32Array.from(lum).sort();
  const lo = sorted[Math.floor(n * 0.02)];
  const hi = sorted[Math.floor(n * 0.98)];
  const span = Math.max(0.05, hi - lo);
  for (let i = 0; i < n; i++) lum[i] = Math.min(1, Math.max(0, (lum[i] - lo) / span));
  const L = boxBlur(lum, cols, rows, 1);
  const D = new Float32Array(n);
  for (let i = 0; i < n; i++) D[i] = Math.pow(1 - L[i], 1.1);
  const ang = orient(L, cols, rows, (x, y) => Math.atan2(y - rows * 0.42, x - cols / 2) + Math.PI / 2);
  return { cols, rows, D, ang };
}

/** No photo: a plain board, value noise for density and flow. */
export function fieldPlain(cols: number): Field {
  const rows = cols;
  const rnd = mulberry32(7);
  const g = 12;
  const gw = Math.ceil(cols / g) + 2;
  const gh = Math.ceil(rows / g) + 2;
  const grid = Array.from({ length: gw * gh }, rnd);
  const noise = (x: number, y: number) => {
    const fx = x / g;
    const fy = y / g;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const v = (a: number, b: number) => grid[(iy + b) * gw + ix + a];
    return (v(0, 0) * (1 - sx) + v(1, 0) * sx) * (1 - sy) + (v(0, 1) * (1 - sx) + v(1, 1) * sx) * sy;
  };
  const n = cols * rows;
  const D = new Float32Array(n);
  const L = new Float32Array(n);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = 0.2 + 0.55 * noise(x, y);
      D[y * cols + x] = v;
      L[y * cols + x] = 1 - v;
    }
  }
  const ang = orient(L, cols, rows, (x, y) => (noise(x + 40, y + 40) > 0.5 ? 0 : Math.PI / 2));
  return { cols, rows, D, ang };
}

export function route(field: Field, face: boolean, seed = 0x6a5a1): Board {
  const { cols, rows, D, ang } = field;
  const rnd = mulberry32(seed);
  const n = cols * rows;
  const occ = new Uint8Array(n);
  const stamp = new Int32Array(n);
  const pos = new Int32Array(n);
  let st = 0;
  const traces: Trace[] = [];
  const M = 2;

  const dirAt = (i: number) => {
    let k = Math.round(ang[i] / (Math.PI / 4)) % 8;
    if (k < 0) k += 8;
    return k;
  };
  const delta = (a: number, b: number) => {
    let d = (b - a) % 8;
    if (d > 4) d -= 8;
    if (d < -4) d += 8;
    return d;
  };
  const clearOf = (x: number, y: number, r: number, p: number) => {
    for (let j = -r; j <= r; j++) {
      const yy = y + j;
      if (yy < 0 || yy >= rows) continue;
      for (let k = -r; k <= r; k++) {
        const xx = x + k;
        if (xx < 0 || xx >= cols) continue;
        const m = yy * cols + xx;
        if (occ[m]) return false;
        if (j * j + k * k <= 2 && stamp[m] === st && Math.abs(pos[m] - p) > 2) return false;
      }
    }
    return true;
  };

  /** Walk from (sx, sy) in one sense. Returns visited cells (excluding the seed). */
  const walk = (sx: number, sy: number, dir0: number, sign: 1 | -1, maxLen: number, dSeed: number, straight: boolean, minD: number) => {
    const out: number[] = [];
    let x = sx;
    let y = sy;
    let dir = dir0;
    let run = 0;
    for (let s = 1; s <= maxLen; s++) {
      if (!straight) {
        const a = dirAt(y * cols + x);
        const b = (a + 4) % 8;
        const want = Math.abs(delta(dir, a)) <= Math.abs(delta(dir, b)) ? a : b;
        const dd = delta(dir, want);
        if (dd !== 0 && run >= 3) {
          dir = (dir + Math.sign(dd) + 8) % 8;
          run = 0;
        }
      }
      const nx = x + DX[dir];
      const ny = y + DY[dir];
      if (nx < M || ny < M || nx >= cols - M || ny >= rows - M) break;
      const i = ny * cols + nx;
      const d = D[i];
      if (d < minD || Math.abs(d - dSeed) > 0.26) break;
      const p = sign * s;
      if (!clearOf(nx, ny, d > 0.2 ? 1 : 2, p)) break;
      stamp[i] = st;
      pos[i] = p;
      out.push(i);
      x = nx;
      y = ny;
      run++;
    }
    return out;
  };

  const commit = (cells: number[], hot: boolean, junctions: boolean) => {
    // cells are in order along the trace
    let dsum = 0;
    for (const c of cells) {
      occ[c] = 1;
      dsum += D[c];
    }
    const mean = dsum / cells.length;
    const w: 0 | 1 | 2 = mean > 0.7 ? 2 : mean > 0.42 ? 1 : 0;
    const vx: number[] = [];
    const cx = (c: number) => c % cols;
    const cy = (c: number) => Math.floor(c / cols);
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      if (k > 0 && k < cells.length - 1) {
        const a = cells[k - 1];
        const b = cells[k + 1];
        // Keep only the bends.
        if (cx(c) - cx(a) === cx(b) - cx(c) && cy(c) - cy(a) === cy(b) - cy(c)) continue;
      }
      vx.push(cx(c) + 0.5, cy(c) + 0.5);
    }
    const pts = Float32Array.from(vx);
    const cum = new Float32Array(pts.length / 2);
    for (let k = 1; k < cum.length; k++) cum[k] = cum[k - 1] + Math.hypot(pts[k * 2] - pts[k * 2 - 2], pts[k * 2 + 1] - pts[k * 2 - 1]);
    const len = cum[cum.length - 1];
    const vr = 0.62 + w * 0.12;
    const pads: Pad[] = [];
    // Vias on a fraction of ends only, so the face does not turn into dots.
    const pv = junctions ? 0.4 : 1;
    if (rnd() < pv) pads.push({ x: pts[0], y: pts[1], r: vr, kind: 0, at: 0 });
    if (rnd() < pv) pads.push({ x: pts[pts.length - 2], y: pts[pts.length - 1], r: vr, kind: 0, at: len });
    if (junctions) {
      for (let k = 1; k < cum.length - 1; k++) {
        if (rnd() < 0.05) pads.push({ x: pts[k * 2], y: pts[k * 2 + 1], r: 0.42 + w * 0.06, kind: 1, at: cum[k] });
      }
    }
    traces.push({ pts, cum, len, w, hot, pads, t0: 0, dur: 0 });
  };

  // 1. Bus bundles in the darkest regions: parallel straight runs with staggered vias.
  let buses = 0;
  for (let attempt = 0; attempt < 1500 && buses < 22; attempt++) {
    const x0 = M + Math.floor(rnd() * (cols - 2 * M));
    const y0 = M + Math.floor(rnd() * (rows - 2 * M));
    const i0 = y0 * cols + x0;
    if (D[i0] < 0.8 || occ[i0]) continue;
    const dir = dirAt(i0);
    const perp = (dir + 2) % 8;
    const step = dir % 2 === 0 ? 2 : 2;
    const members = 4 + Math.floor(rnd() * 4);
    const made: number[][] = [];
    for (let j = 0; j < members; j++) {
      const sx = x0 + DX[perp] * step * j;
      const sy = y0 + DY[perp] * step * j;
      if (sx < M || sy < M || sx >= cols - M || sy >= rows - M) break;
      const si = sy * cols + sx;
      if (D[si] < 0.7) break;
      st++;
      if (!clearOf(sx, sy, 1, 0)) break;
      stamp[si] = st;
      pos[si] = 0;
      const len = 10 + Math.floor(D[si] * 26 * (0.7 + rnd() * 0.5));
      const f = walk(sx, sy, dir, 1, len, D[si], true, 0.62);
      const b = walk(sx, sy, (dir + 4) % 8, -1, Math.floor(len * (0.4 + rnd() * 0.5)), D[si], true, 0.62);
      const cells = [...b.reverse(), si, ...f];
      if (cells.length < 7) break;
      made.push(cells);
      commit(cells, false, false);
    }
    if (made.length >= 3) buses++;
    else {
      // Too thin to read as a bus: release it.
      for (let k = 0; k < made.length; k++) {
        traces.pop();
        for (const c of made[k]) occ[c] = 0;
      }
    }
  }

  // 2. Contour traces, seeded by darkness.
  const budget = n * 2;
  for (let a = 0; a < budget; a++) {
    const x = M + Math.floor(rnd() * (cols - 2 * M));
    const y = M + Math.floor(rnd() * (rows - 2 * M));
    const i = y * cols + x;
    const d = D[i];
    if (d < 0.1 || occ[i] || rnd() > Math.pow(d, 1.2)) continue;
    st++;
    if (!clearOf(x, y, d > 0.2 ? 1 : 2, 0)) continue;
    stamp[i] = st;
    pos[i] = 0;
    const dir = rnd() < 0.5 ? dirAt(i) : (dirAt(i) + 4) % 8;
    const len = Math.floor((4 + d * 34) * (0.6 + rnd() * 0.7));
    const f = walk(x, y, dir, 1, len, d, false, 0.08);
    const b = walk(x, y, (dir + 4) % 8, -1, Math.floor(len * 0.6), d, false, 0.08);
    const cells = [...b.reverse(), i, ...f];
    if (cells.length < 3) continue;
    commit(cells, rnd() < 0.035, true);
  }

  // 3. Sparse dot grid where the board is bare.
  const dots: number[] = [];
  for (let y = 3; y < rows - 2; y += 5) {
    for (let x = 3; x < cols - 2; x += 5) {
      const i = y * cols + x;
      if (D[i] < 0.1 && !occ[i]) dots.push(x + 0.5, y + 0.5);
    }
  }

  // 4. Draw-in order: from the darkness-weighted centre outwards.
  let cx = cols / 2;
  let cy = rows / 2;
  if (face) {
    let sw = 0;
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < n; i++) {
      const wgt = D[i] * D[i];
      sw += wgt;
      sx += (i % cols) * wgt;
      sy += Math.floor(i / cols) * wgt;
    }
    if (sw > 0) {
      cx = sx / sw;
      cy = sy / sw;
    }
  }
  let far = 1;
  const dist = traces.map((t) => {
    const mx = t.pts[Math.floor(t.pts.length / 4) * 2];
    const my = t.pts[Math.floor(t.pts.length / 4) * 2 + 1];
    const d = Math.hypot(mx - cx, my - cy);
    far = Math.max(far, d);
    return d;
  });
  let total = 0;
  traces.forEach((t, k) => {
    t.t0 = (dist[k] / far) * 1.95 + rnd() * 0.15;
    t.dur = Math.min(0.5, 0.12 + t.len * 0.01);
    total = Math.max(total, t.t0 + t.dur + 0.25);
  });
  traces.sort((p, q) => p.t0 - q.t0);

  return { cols, rows, traces, dots: Float32Array.from(dots), face, total, tone: face ? D : new Float32Array(0) };
}

type Baked = {
  w: number;
  h: number;
  traces: { p: number[]; w: number; n?: number; o: number }[];
  pads?: { x: number; y: number; r: number; o: number }[];
};

/** Precomputed geometry (routed offline) as a board. */
export function fromBaked(j: Baked): Board {
  const traces: Trace[] = [];
  let total = 0;
  for (const t of j.traces) {
    if (!t.p || t.p.length < 4) continue;
    const pts = Float32Array.from(t.p);
    const cum = new Float32Array(pts.length / 2);
    for (let k = 1; k < cum.length; k++) cum[k] = cum[k - 1] + Math.hypot(pts[k * 2] - pts[k * 2 - 2], pts[k * 2 + 1] - pts[k * 2 - 1]);
    const len = cum[cum.length - 1];
    const t0 = Math.min(1, Math.max(0, t.o)) * 1.95;
    const dur = Math.min(0.45, 0.1 + (len / j.h) * 3);
    total = Math.max(total, t0 + dur + 0.25);
    traces.push({ pts, cum, len, w: 0, u: t.w, hot: t.n === 1, pads: [], t0, dur });
  }
  for (const p of j.pads ?? []) {
    const t0 = Math.min(1, Math.max(0, p.o)) * 1.95;
    traces.push({
      pts: Float32Array.of(p.x, p.y),
      cum: Float32Array.of(0),
      len: 0,
      w: 0,
      hot: false,
      pads: [{ x: p.x, y: p.y, r: p.r, kind: 0, at: 0 }],
      t0,
      dur: 0.01,
    });
  }
  traces.sort((a, b) => a.t0 - b.t0);
  return { cols: j.w, rows: j.h, traces, dots: new Float32Array(0), face: true, total, tone: new Float32Array(0) };
}
