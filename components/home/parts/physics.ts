/**
 * A small 2D rigid-body world for the parts tray: circles and oriented boxes
 * inside an axis-aligned box. Sequential impulses for velocities (normal +
 * Coulomb friction + restitution), then a separate positional pass for
 * penetration, so resting stacks do not gain energy. Fixed timestep; the
 * caller owns the clock. Units are CSS pixels and seconds.
 */

export type Shape = { kind: 'circle'; r: number } | { kind: 'box'; hw: number; hh: number };

export type Body = {
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  w: number;
  invM: number;
  invI: number;
  shape: Shape;
  friction: number;
  restitution: number;
  /** Seconds this body has been nearly still. */
  rest: number;
  /** Bounding radius, for the broad phase. */
  rad: number;
  /** Smoothed squared speed; single-step spikes from stacked contacts do not keep a body awake. */
  motion: number;
};

type Contact = {
  a: Body;
  b: Body;
  nx: number;
  ny: number;
  px: number;
  py: number;
  depth: number;
  // solver scratch
  rax: number;
  ray: number;
  rbx: number;
  rby: number;
  mN: number;
  mT: number;
  pn: number;
  pt: number;
  bounce: number;
  mu: number;
};

type Grab = {
  body: Body;
  /** Anchor in body space. */
  lx: number;
  ly: number;
  tx: number;
  ty: number;
  // solver scratch
  rx: number;
  ry: number;
  k11: number;
  k12: number;
  k22: number;
  gamma: number;
  bx: number;
  by: number;
  ix: number;
  iy: number;
  maxImpulse: number;
};

export const STEP = 1 / 120;
const ITERATIONS = 10;
const POS_ITERATIONS = 3;
const SLOP = 0.4;
const POS_BETA = 0.35;
const MAX_CORRECTION = 6;
const BOUNCE_THRESHOLD = 90;
const MAX_SPEED = 2200;
const MAX_SPIN = 28;
const SLEEP_V = 9;
const SLEEP_W = 0.12;
const SLEEP_TIME = 0.45;

/** A static, immovable body used as the "other side" of every wall contact. */
const WALL: Body = { x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, invM: 0, invI: 0, shape: { kind: 'circle', r: 0 }, friction: 0.7, restitution: 0.2, rest: 0, rad: 0, motion: 0 };

export function makeBody(shape: Shape, x: number, y: number, a: number, opts: { density?: number; friction?: number; restitution?: number } = {}): Body {
  const density = opts.density ?? 1;
  let m: number;
  let I: number;
  let rad: number;
  if (shape.kind === 'circle') {
    m = Math.PI * shape.r * shape.r * density;
    I = 0.5 * m * shape.r * shape.r;
    rad = shape.r;
  } else {
    const w = shape.hw * 2;
    const h = shape.hh * 2;
    m = w * h * density;
    I = (m * (w * w + h * h)) / 12;
    rad = Math.hypot(shape.hw, shape.hh);
  }
  return { x, y, a, vx: 0, vy: 0, w: 0, invM: 1 / m, invI: 1 / I, shape, friction: opts.friction ?? 0.6, restitution: opts.restitution ?? 0.2, rest: 0, rad, motion: 1e4 };
}

export class World {
  bodies: Body[] = [];
  width: number;
  height: number;
  gravity = 2400;
  grab: Grab | null = null;
  asleep = false;
  private calm = 0;
  private contacts: Contact[] = [];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  wake() {
    this.asleep = false;
    this.calm = 0;
    for (const b of this.bodies) {
      b.rest = 0;
      b.motion = Math.max(b.motion, SLEEP_V * SLEEP_V * 4);
    }
  }

  freeze() {
    for (const b of this.bodies) {
      b.vx = b.vy = b.w = 0;
      b.rest = SLEEP_TIME;
    }
    this.asleep = true;
  }

  startGrab(body: Body, wx: number, wy: number) {
    const c = Math.cos(body.a);
    const s = Math.sin(body.a);
    const dx = wx - body.x;
    const dy = wy - body.y;
    this.grab = {
      body,
      lx: c * dx + s * dy,
      ly: -s * dx + c * dy,
      tx: wx,
      ty: wy,
      rx: 0,
      ry: 0,
      k11: 0,
      k12: 0,
      k22: 0,
      gamma: 0,
      bx: 0,
      by: 0,
      ix: 0,
      iy: 0,
      maxImpulse: 0,
    };
    this.wake();
  }

  moveGrab(wx: number, wy: number) {
    if (!this.grab) return;
    this.grab.tx = Math.min(this.width - 2, Math.max(2, wx));
    this.grab.ty = Math.min(this.height - 2, Math.max(2, wy));
    this.asleep = false;
  }

  endGrab() {
    const g = this.grab;
    this.grab = null;
    if (!g) return;
    const b = g.body;
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) {
      b.vx *= MAX_SPEED / sp;
      b.vy *= MAX_SPEED / sp;
    }
  }

  step(dt: number = STEP) {
    if (this.asleep) return;
    const bodies = this.bodies;

    // 1. Forces.
    for (const b of bodies) {
      b.vy += this.gravity * dt;
      const lin = 1 / (1 + dt * 0.08);
      const ang = 1 / (1 + dt * (b.shape.kind === 'circle' ? 1.6 : 0.9));
      b.vx *= lin;
      b.vy *= lin;
      b.w *= ang;
    }

    // 2. Velocity constraints.
    this.collide();
    for (const c of this.contacts) this.prepare(c);
    const g = this.grab;
    if (g) this.prepareGrab(g, dt);
    for (let i = 0; i < ITERATIONS; i++) {
      if (g) this.solveGrab(g);
      for (const c of this.contacts) this.solve(c);
    }

    // 3. Integrate.
    for (const b of bodies) {
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > MAX_SPEED) {
        b.vx *= MAX_SPEED / sp;
        b.vy *= MAX_SPEED / sp;
      }
      if (b.w > MAX_SPIN) b.w = MAX_SPIN;
      else if (b.w < -MAX_SPIN) b.w = -MAX_SPIN;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.w * dt;
    }

    // 4. Positions: push overlapping bodies apart directly.
    for (let i = 0; i < POS_ITERATIONS; i++) {
      this.collide();
      let worst = 0;
      for (const c of this.contacts) worst = Math.max(worst, this.correct(c));
      if (worst < SLOP * 1.5) break;
    }

    // 5. Sleep. The whole tray sleeps together; any grab wakes it. A tray
    // that has only crept for a while also sleeps, so it never shimmers.
    let all = !g;
    let calm = !g;
    for (const b of bodies) {
      const m = b.vx * b.vx + b.vy * b.vy + b.w * b.w * b.rad * b.rad;
      b.motion = b.motion * 0.9 + m * 0.1;
      if (b.motion < SLEEP_V * SLEEP_V && Math.abs(b.w) < SLEEP_W * 4) b.rest += dt;
      else b.rest = 0;
      if (b.rest < SLEEP_TIME) all = false;
      if (b.motion > SLEEP_V * SLEEP_V * 6) calm = false;
    }
    this.calm = calm ? this.calm + dt : 0;
    if (all || this.calm > 1.2) this.freeze();
  }

  // ---------------------------------------------------------------- contacts

  private collide() {
    const out: Contact[] = [];
    const bodies = this.bodies;
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      walls(a, this.width, this.height, out);
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const r = a.rad + b.rad;
        if (dx * dx + dy * dy > r * r) continue;
        pair(a, b, out);
      }
    }
    this.contacts = out;
  }

  private prepare(c: Contact) {
    const { a, b, nx, ny } = c;
    c.rax = c.px - a.x;
    c.ray = c.py - a.y;
    c.rbx = c.px - b.x;
    c.rby = c.py - b.y;
    const ran = c.rax * ny - c.ray * nx;
    const rbn = c.rbx * ny - c.rby * nx;
    const kn = a.invM + b.invM + a.invI * ran * ran + b.invI * rbn * rbn;
    c.mN = kn > 0 ? 1 / kn : 0;
    const tx = -ny;
    const ty = nx;
    const rat = c.rax * ty - c.ray * tx;
    const rbt = c.rbx * ty - c.rby * tx;
    const kt = a.invM + b.invM + a.invI * rat * rat + b.invI * rbt * rbt;
    c.mT = kt > 0 ? 1 / kt : 0;
    c.pn = 0;
    c.pt = 0;
    c.mu = Math.sqrt(a.friction * b.friction);
    const vn = relVel(c, nx, ny);
    const e = Math.max(a.restitution, b.restitution);
    c.bounce = vn < -BOUNCE_THRESHOLD ? -e * vn : 0;
  }

  private solve(c: Contact) {
    const { a, b, nx, ny } = c;
    // normal
    const vn = relVel(c, nx, ny);
    let dPn = c.mN * (c.bounce - vn);
    const pn0 = c.pn;
    c.pn = Math.max(pn0 + dPn, 0);
    dPn = c.pn - pn0;
    apply(c, nx * dPn, ny * dPn);
    // friction
    const tx = -ny;
    const ty = nx;
    const vt = relVel(c, tx, ty);
    let dPt = -c.mT * vt;
    const max = c.mu * c.pn;
    const pt0 = c.pt;
    c.pt = Math.min(max, Math.max(-max, pt0 + dPt));
    dPt = c.pt - pt0;
    apply(c, tx * dPt, ty * dPt);
    void a;
    void b;
  }

  private correct(c: Contact) {
    const { a, b, nx, ny } = c;
    const C = Math.min(MAX_CORRECTION, POS_BETA * (c.depth - SLOP));
    if (C <= 0) return c.depth;
    const rax = c.px - a.x;
    const ray = c.py - a.y;
    const rbx = c.px - b.x;
    const rby = c.py - b.y;
    const ran = rax * ny - ray * nx;
    const rbn = rbx * ny - rby * nx;
    const k = a.invM + b.invM + a.invI * ran * ran + b.invI * rbn * rbn;
    if (k <= 0) return c.depth;
    const P = C / k;
    a.x -= nx * P * a.invM;
    a.y -= ny * P * a.invM;
    a.a -= a.invI * ran * P;
    b.x += nx * P * b.invM;
    b.y += ny * P * b.invM;
    b.a += b.invI * rbn * P;
    return c.depth;
  }

  // ------------------------------------------------------------ grab joint

  private prepareGrab(g: Grab, dt: number) {
    const b = g.body;
    const c = Math.cos(b.a);
    const s = Math.sin(b.a);
    g.rx = c * g.lx - s * g.ly;
    g.ry = s * g.lx + c * g.ly;
    const m = 1 / b.invM;
    const omega = 2 * Math.PI * 6;
    const zeta = 0.75;
    const d = 2 * m * zeta * omega;
    const k = m * omega * omega;
    let gamma = dt * (d + dt * k);
    gamma = gamma > 0 ? 1 / gamma : 0;
    const beta = dt * k * gamma;
    g.gamma = gamma;
    const a11 = b.invM + b.invI * g.ry * g.ry + gamma;
    const a12 = -b.invI * g.rx * g.ry;
    const a22 = b.invM + b.invI * g.rx * g.rx + gamma;
    const det = a11 * a22 - a12 * a12;
    const inv = det !== 0 ? 1 / det : 0;
    g.k11 = inv * a22;
    g.k12 = -inv * a12;
    g.k22 = inv * a11;
    g.bx = (b.x + g.rx - g.tx) * beta;
    g.by = (b.y + g.ry - g.ty) * beta;
    g.ix = 0;
    g.iy = 0;
    g.maxImpulse = m * 60000 * dt;
    // A held part should not spin like a propeller.
    b.w *= 0.97;
  }

  private solveGrab(g: Grab) {
    const b = g.body;
    const cvx = b.vx - b.w * g.ry;
    const cvy = b.vy + b.w * g.rx;
    const rx = -(cvx + g.bx + g.gamma * g.ix);
    const ry = -(cvy + g.by + g.gamma * g.iy);
    let ix = g.k11 * rx + g.k12 * ry;
    let iy = g.k12 * rx + g.k22 * ry;
    const ox = g.ix;
    const oy = g.iy;
    g.ix += ix;
    g.iy += iy;
    const len = Math.hypot(g.ix, g.iy);
    if (len > g.maxImpulse) {
      g.ix *= g.maxImpulse / len;
      g.iy *= g.maxImpulse / len;
    }
    ix = g.ix - ox;
    iy = g.iy - oy;
    b.vx += ix * b.invM;
    b.vy += iy * b.invM;
    b.w += b.invI * (g.rx * iy - g.ry * ix);
  }
}

// ------------------------------------------------------------------ helpers

function relVel(c: Contact, dx: number, dy: number) {
  const { a, b } = c;
  const vax = a.vx - a.w * c.ray;
  const vay = a.vy + a.w * c.rax;
  const vbx = b.vx - b.w * c.rby;
  const vby = b.vy + b.w * c.rbx;
  return (vbx - vax) * dx + (vby - vay) * dy;
}

function apply(c: Contact, px: number, py: number) {
  const { a, b } = c;
  a.vx -= px * a.invM;
  a.vy -= py * a.invM;
  a.w -= a.invI * (c.rax * py - c.ray * px);
  b.vx += px * b.invM;
  b.vy += py * b.invM;
  b.w += b.invI * (c.rbx * py - c.rby * px);
}

function contact(a: Body, b: Body, nx: number, ny: number, px: number, py: number, depth: number): Contact {
  return { a, b, nx, ny, px, py, depth, rax: 0, ray: 0, rbx: 0, rby: 0, mN: 0, mT: 0, pn: 0, pt: 0, bounce: 0, mu: 0 };
}

/** Box corners in world space, in order around the box. */
export function corners(b: Body): [number, number][] {
  if (b.shape.kind !== 'box') return [];
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  const { hw, hh } = b.shape;
  const out: [number, number][] = [];
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const lx = sx * hw;
    const ly = sy * hh;
    out.push([b.x + c * lx - s * ly, b.y + s * lx + c * ly]);
  }
  return out;
}

/** The tray is four half-planes. A body can never be "past" one, so nothing tunnels out. */
function walls(b: Body, W: number, H: number, out: Contact[]) {
  // planes: inward normal (nx, ny) and offset o, inside when n·p >= o
  const planes: [number, number, number][] = [
    [0, -1, -H], // floor
    [0, 1, 0], // ceiling
    [1, 0, 0], // left
    [-1, 0, -W], // right
  ];
  for (const [nx, ny, o] of planes) {
    if (b.shape.kind === 'circle') {
      const r = b.shape.r;
      const sep = nx * b.x + ny * b.y - o - r;
      if (sep < 0) out.push(contact(WALL, b, nx, ny, b.x - nx * r, b.y - ny * r, -sep));
    } else {
      // quick reject
      if (nx * b.x + ny * b.y - o > b.rad) continue;
      for (const [px, py] of corners(b)) {
        const sep = nx * px + ny * py - o;
        if (sep < 0) out.push(contact(WALL, b, nx, ny, px, py, -sep));
      }
    }
  }
}

function pair(a: Body, b: Body, out: Contact[]) {
  const ka = a.shape.kind;
  const kb = b.shape.kind;
  if (ka === 'circle' && kb === 'circle') circleCircle(a, b, out);
  else if (ka === 'box' && kb === 'circle') boxCircle(a, b, out, false);
  else if (ka === 'circle' && kb === 'box') boxCircle(b, a, out, true);
  else boxBox(a, b, out);
}

function circleCircle(a: Body, b: Body, out: Contact[]) {
  const ra = (a.shape as { r: number }).r;
  const rb = (b.shape as { r: number }).r;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d >= ra + rb) return;
  const nx = d > 1e-6 ? dx / d : 0;
  const ny = d > 1e-6 ? dy / d : 1;
  const depth = ra + rb - d;
  out.push(contact(a, b, nx, ny, a.x + nx * (ra - depth / 2), a.y + ny * (ra - depth / 2), depth));
}

/** box `bx` against circle `ci`. Normal from box to circle, flipped if the circle is body A. */
function boxCircle(bx: Body, ci: Body, out: Contact[], circleIsA: boolean) {
  const { hw, hh } = bx.shape as { hw: number; hh: number };
  const r = (ci.shape as { r: number }).r;
  const c = Math.cos(bx.a);
  const s = Math.sin(bx.a);
  const dx = ci.x - bx.x;
  const dy = ci.y - bx.y;
  const lx = c * dx + s * dy;
  const ly = -s * dx + c * dy;
  let nlx: number;
  let nly: number;
  let depth: number;
  let qx: number;
  let qy: number;
  if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) {
    // centre inside the box: push out through the nearest face
    const ex = hw - Math.abs(lx);
    const ey = hh - Math.abs(ly);
    if (ex < ey) {
      nlx = Math.sign(lx) || 1;
      nly = 0;
      depth = ex + r;
      qx = nlx * hw;
      qy = ly;
    } else {
      nlx = 0;
      nly = Math.sign(ly) || 1;
      depth = ey + r;
      qx = lx;
      qy = nly * hh;
    }
  } else {
    qx = Math.max(-hw, Math.min(hw, lx));
    qy = Math.max(-hh, Math.min(hh, ly));
    const ox = lx - qx;
    const oy = ly - qy;
    const d = Math.hypot(ox, oy);
    if (d >= r) return;
    nlx = ox / d;
    nly = oy / d;
    depth = r - d;
  }
  let nx = c * nlx - s * nly;
  let ny = s * nlx + c * nly;
  const px = bx.x + c * qx - s * qy;
  const py = bx.y + s * qx + c * qy;
  if (circleIsA) {
    nx = -nx;
    ny = -ny;
    out.push(contact(ci, bx, nx, ny, px, py, depth));
  } else out.push(contact(bx, ci, nx, ny, px, py, depth));
}

type Axis = { ux: number; uy: number; h: number; tx: number; ty: number; t: number };

function axes(b: Body): [Axis, Axis] {
  const { hw, hh } = b.shape as { hw: number; hh: number };
  const c = Math.cos(b.a);
  const s = Math.sin(b.a);
  return [
    { ux: c, uy: s, h: hw, tx: -s, ty: c, t: hh },
    { ux: -s, uy: c, h: hh, tx: c, ty: s, t: hw },
  ];
}

/** Half-extent of box `b` projected on unit vector (x, y). */
function project(b: Body, x: number, y: number) {
  const [A, B] = axes(b);
  return A.h * Math.abs(A.ux * x + A.uy * y) + B.h * Math.abs(B.ux * x + B.uy * y);
}

function boxBox(a: Body, b: Body, out: Contact[]) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const axA = axes(a);
  const axB = axes(b);

  // SAT: find the axis of least penetration. Prefer A's faces slightly so the
  // reference face does not flip between frames.
  let best = -Infinity;
  let ref: Body = a;
  let inc: Body = b;
  let axis: Axis = axA[0];
  let flip = false;
  for (const ax of axA) {
    const sep = Math.abs(dx * ax.ux + dy * ax.uy) - ax.h - project(b, ax.ux, ax.uy);
    if (sep > 0) return;
    if (sep > best) {
      best = sep;
      ref = a;
      inc = b;
      axis = ax;
      flip = false;
    }
  }
  for (const ax of axB) {
    const sep = Math.abs(dx * ax.ux + dy * ax.uy) - ax.h - project(a, ax.ux, ax.uy);
    if (sep > 0) return;
    if (sep > best * 0.95 + 0.1) {
      best = sep;
      ref = b;
      inc = a;
      axis = ax;
      flip = true;
    }
  }

  // Reference face normal, pointing from ref towards inc.
  const sgn = (inc.x - ref.x) * axis.ux + (inc.y - ref.y) * axis.uy >= 0 ? 1 : -1;
  const nx = axis.ux * sgn;
  const ny = axis.uy * sgn;

  // Incident face: the face of inc most opposed to n.
  const axI = axes(inc);
  let fx = 0;
  let fy = 0;
  let fh = 0;
  let gx = 0;
  let gy = 0;
  let gh = 0;
  let most = Infinity;
  for (const ax of axI) {
    for (const sg of [1, -1]) {
      const d = (ax.ux * nx + ax.uy * ny) * sg;
      if (d < most) {
        most = d;
        fx = ax.ux * sg;
        fy = ax.uy * sg;
        fh = ax.h;
        gx = ax.tx;
        gy = ax.ty;
        gh = ax.t;
      }
    }
  }
  const fcx = inc.x + fx * fh;
  const fcy = inc.y + fy * fh;
  let pts: [number, number][] = [
    [fcx + gx * gh, fcy + gy * gh],
    [fcx - gx * gh, fcy - gy * gh],
  ];

  // Clip against the reference face's side planes.
  const tx = axis.tx;
  const ty = axis.ty;
  const tc = tx * ref.x + ty * ref.y;
  pts = clip(pts, tx, ty, tc + axis.t);
  if (pts.length < 2) return;
  pts = clip(pts, -tx, -ty, -tc + axis.t);
  if (pts.length < 2) return;

  const nc = nx * ref.x + ny * ref.y + axis.h;
  for (const [px, py] of pts) {
    const sep = nx * px + ny * py - nc;
    if (sep <= 0) {
      const cx = px - (nx * sep) / 2;
      const cy = py - (ny * sep) / 2;
      if (flip) out.push(contact(a, b, -nx, -ny, cx, cy, -sep));
      else out.push(contact(a, b, nx, ny, cx, cy, -sep));
    }
  }
}

/** Keep the part of a segment where n·p <= o. */
function clip(pts: [number, number][], nx: number, ny: number, o: number): [number, number][] {
  const [p, q] = pts;
  const d1 = nx * p[0] + ny * p[1] - o;
  const d2 = nx * q[0] + ny * q[1] - o;
  const out: [number, number][] = [];
  if (d1 <= 0) out.push(p);
  if (d2 <= 0) out.push(q);
  if (d1 * d2 < 0) {
    const t = d1 / (d1 - d2);
    out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
  }
  return out;
}
