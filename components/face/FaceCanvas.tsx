"use client";

import { useEffect, useRef, useState } from "react";
import {
  fieldFromImage,
  fieldPlain,
  fromBaked,
  route,
  type Board,
  type Trace,
} from "./circuit";
import { Flow } from "./flow";
import s from "./Face.module.css";

const VIEWS = [
  {
    id: "front",
    src: "/images/me/front.webp",
    json: "/images/me/front.traces.json",
  },
  {
    id: "profile",
    src: "/images/me/profile.webp",
    json: "/images/me/profile.traces.json",
  },
] as const;
type ViewId = (typeof VIEWS)[number]["id"];

const COLS = 280;
/** Trace widths in CSS px: hairline for light skin, heavier for shadow and hair. */
const WIDTH_PX = [0.75, 1.25, 1.9];
const POP = 0.22;
const OUT = 0.3;

type RGB = [number, number, number];
type Palette = {
  copperRGB: RGB;
  copper: string;
  pad: string;
  hot: string;
  hotHead: string;
  dot: string;
  rule: string;
  hole: string;
  bright: string;
  brightPad: string;
  glow: string;
  flowCore: string;
  flowGlow: string;
  flowFlash: string;
};

/** Resolves any CSS colour (oklch included) to sRGB through a 1px canvas. */
function rgbOf(css: string): RGB {
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#000";
  g.fillStyle = css;
  g.fillRect(0, 0, 1, 1);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0], d[1], d[2]];
}
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: RGB, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const luma = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;

function palette(el: HTMLElement): Palette {
  const cs = getComputedStyle(el);
  const v = (name: string, fb: string) =>
    cs.getPropertyValue(name).trim() || fb;
  const white: RGB = [255, 255, 255];
  let copper = rgbOf(v("--copper", "#e0a26f"));
  // The board is dark in both themes; lift the light-theme copper so it reads on it.
  if (luma(copper) < 0.45) copper = mix(copper, [244, 190, 140], 0.55);
  const signal = rgbOf(v("--signal", "#f75f4f"));
  const ink3 = rgbOf(v("--ink-3", "#8e9fa3"));
  const bg = rgbOf(v("--bg", "#020b0d"));
  const rule = rgbOf(v("--rule", "#1b2b2e"));
  return {
    copperRGB: copper,
    copper: css(copper, 0.9),
    pad: css(mix(copper, white, 0.22)),
    hot: css(signal, 0.95),
    hotHead: css(mix(signal, white, 0.55)),
    dot: css(ink3, 0.3),
    rule: css(rule),
    hole: css(bg),
    bright: css(mix(copper, white, 0.72)),
    brightPad: css(white),
    glow: css(copper, 0.14),
    flowCore: css(mix(copper, white, 0.75), 0.95),
    flowGlow: css(signal, 0.28),
    flowFlash: css(mix(copper, white, 0.5), 0.8),
  };
}

/** Adds the stretch of a trace between lengths a and b to the current path. */
function pathRange(
  g: CanvasRenderingContext2D,
  t: Trace,
  a: number,
  b: number,
  k: number,
  ox: number,
  oy: number,
) {
  const { pts, cum } = t;
  const n = cum.length;
  let started = false;
  for (let i = 0; i < n - 1; i++) {
    const s0 = cum[i];
    const s1 = cum[i + 1];
    if (s1 < a) continue;
    if (s0 > b) break;
    const seg = s1 - s0 || 1;
    const x0 = pts[i * 2];
    const y0 = pts[i * 2 + 1];
    const x1 = pts[i * 2 + 2];
    const y1 = pts[i * 2 + 3];
    if (!started) {
      const u = Math.max(0, (a - s0) / seg);
      g.moveTo(ox + (x0 + (x1 - x0) * u) * k, oy + (y0 + (y1 - y0) * u) * k);
      started = true;
    }
    const u = Math.min(1, (b - s0) / seg);
    g.lineTo(ox + (x0 + (x1 - x0) * u) * k, oy + (y0 + (y1 - y0) * u) * k);
  }
}

function pointAt(t: Trace, l: number): [number, number] {
  const { pts, cum } = t;
  for (let i = 0; i < cum.length - 1; i++) {
    if (cum[i + 1] >= l) {
      const u = (l - cum[i]) / (cum[i + 1] - cum[i] || 1);
      return [
        pts[i * 2] + (pts[i * 2 + 2] - pts[i * 2]) * u,
        pts[i * 2 + 1] + (pts[i * 2 + 3] - pts[i * 2 + 1]) * u,
      ];
    }
  }
  return [pts[pts.length - 2], pts[pts.length - 1]];
}

type Geo = {
  k: number;
  ox: number;
  oy: number;
  dpr: number;
  w: number;
  h: number;
};

function drawPad(
  g: CanvasRenderingContext2D,
  t: Trace,
  p: Trace["pads"][number],
  geo: Geo,
  pal: Palette,
  bright: boolean,
  scale = 1,
) {
  const { k, ox, oy } = geo;
  const x = ox + p.x * k;
  const y = oy + p.y * k;
  g.beginPath();
  if (p.kind === 0) {
    g.arc(x, y, p.r * k * scale, 0, Math.PI * 2);
    g.fillStyle = bright ? pal.brightPad : t.hot ? pal.hotHead : pal.pad;
    g.fill();
    g.beginPath();
    g.arc(x, y, p.r * 0.42 * k * scale, 0, Math.PI * 2);
    g.fillStyle = pal.hole;
    g.fill();
  } else {
    const r = p.r * k * scale;
    g.rect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = bright ? pal.brightPad : pal.pad;
    g.fill();
  }
}

/** Device-px stroke width; never under 0.6 CSS px so hairlines survive on phones. */
const widthOf = (t: Trace, geo: Geo) =>
  t.u !== undefined
    ? Math.max(0.6 * geo.dpr, t.u * geo.k)
    : WIDTH_PX[t.w] * geo.dpr;

/** One path per width and net, so thousands of traces cost a handful of strokes. */
function strokeTraces(
  g: CanvasRenderingContext2D,
  traces: Trace[],
  geo: Geo,
  pal: Palette,
  bright: boolean,
  upto?: (t: Trace) => number,
) {
  const { k, ox, oy, dpr } = geo;
  g.lineCap = "round";
  g.lineJoin = "round";
  const groups = new Map<number, Trace[]>();
  for (const t of traces) {
    const key = Math.round(widthOf(t, geo) * 4) * 2 + (t.hot ? 1 : 0);
    let list = groups.get(key);
    if (!list) groups.set(key, (list = []));
    list.push(t);
  }
  for (const [key, list] of groups) {
    g.beginPath();
    let any = false;
    for (const t of list) {
      const l = upto ? upto(t) : t.len;
      if (l <= 0) continue;
      pathRange(g, t, 0, l, k, ox, oy);
      any = true;
    }
    if (!any) continue;
    g.lineWidth = (key >> 1) / 4 + (bright ? 0.35 * dpr : 0);
    g.strokeStyle = bright ? pal.bright : key & 1 ? pal.hot : pal.copper;
    g.stroke();
  }
}

/** The faint copper wash of the photo's tones under the traces. */
function toneLayer(board: Board, pal: Palette) {
  if (!board.tone.length) return null;
  const c = document.createElement("canvas");
  c.width = board.cols;
  c.height = board.rows;
  const g = c.getContext("2d")!;
  const img = g.createImageData(board.cols, board.rows);
  const [r, gg, b] = pal.copperRGB;
  for (let i = 0; i < board.tone.length; i++) {
    img.data[i * 4] = r;
    img.data[i * 4 + 1] = gg;
    img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = Math.min(1, board.tone[i]) * 255 * 0.07;
  }
  g.putImageData(img, 0, 0);
  return c;
}

/** Everything static: board edge, mounting holes, wash, dot grid, and the given traces. */
function paintBoard(
  g: CanvasRenderingContext2D,
  board: Board,
  traces: Trace[],
  geo: Geo,
  pal: Palette,
  bright: boolean,
  tone: HTMLCanvasElement | null,
) {
  const { k, ox, oy, dpr } = geo;
  g.clearRect(0, 0, geo.w, geo.h);
  if (!bright) {
    const bw = board.cols * k;
    const bh = board.rows * k;
    if (tone) {
      g.imageSmoothingEnabled = true;
      g.drawImage(tone, ox, oy, bw, bh);
    }
    g.lineWidth = dpr;
    g.strokeStyle = pal.rule;
    g.beginPath();
    g.roundRect(ox + 0.5 * dpr, oy + 0.5 * dpr, bw - dpr, bh - dpr, 8 * dpr);
    g.stroke();
    const m = 10 * dpr;
    for (const [hx, hy] of [
      [m, m],
      [bw - m, m],
      [m, bh - m],
      [bw - m, bh - m],
    ]) {
      g.beginPath();
      g.arc(ox + hx, oy + hy, 3.5 * dpr, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = pal.dot;
    const r = Math.max(1, 0.9 * dpr);
    for (let i = 0; i < board.dots.length; i += 2) {
      g.fillRect(
        ox + board.dots[i] * k - r / 2,
        oy + board.dots[i + 1] * k - r / 2,
        r,
        r,
      );
    }
  }
  strokeTraces(g, traces, geo, pal, bright);
  for (const t of traces)
    for (const p of t.pads) drawPad(g, t, p, geo, pal, bright);
}

function load(src: string) {
  return new Promise<HTMLImageElement | null>((res) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => res(img.naturalWidth > 0 ? img : null);
    img.onerror = () => res(null);
    img.src = src;
  });
}

type Api = { show: (id: ViewId) => void };

export default function FaceCanvas() {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const ov = useRef<HTMLCanvasElement>(null);
  const api = useRef<Api | null>(null);
  const [view, setView] = useState<ViewId>("front");
  const [canSwitch, setCanSwitch] = useState(false);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    const host = wrap.current;
    const canvas = cv.current;
    const over = ov.current;
    if (!host || !canvas || !over) return;
    const ctx = canvas.getContext("2d");
    const octx = over.getContext("2d");
    if (!ctx || !octx) return;

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const base = document.createElement("canvas");
    const lit = document.createElement("canvas");
    const lens = document.createElement("canvas");
    const boards = new Map<ViewId, Board>();
    const images = new Map<ViewId, Promise<HTMLImageElement | null>>();
    let board: Board | null = null;
    let tone: HTMLCanvasElement | null = null;
    let pal = palette(host);
    let geo: Geo = { k: 1, ox: 0, oy: 0, dpr: 1, w: 0, h: 0 };
    let clock = 0;
    let last = 0;
    let raf = 0;
    let committed = 0;
    let active: Trace[] = [];
    let done = false;
    let leaving = -1;
    let next: Board | null = null;
    let pointer: { x: number; y: number } | null = null;
    let flow: Flow | null = null;
    let dirty = false;
    let onscreen = true;
    const flowing = () =>
      done && !reduce && !!flow && onscreen && !document.hidden;
    let alive = true;
    let switching = false;
    const rnd = (() => {
      let a = 0x51ed;
      return () => {
        a = (a * 1103515245 + 12345) & 0x7fffffff;
        return a / 0x7fffffff;
      };
    })();

    const imageOf = (id: ViewId) => {
      let p = images.get(id);
      if (!p) {
        p = load(VIEWS.find((v) => v.id === id)!.src);
        images.set(id, p);
      }
      return p;
    };

    const layout = () => {
      if (!board) return;
      const r = host.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const aspect = board.rows / board.cols;
      let cssW = r.width;
      let cssH = cssW * aspect;
      if (cssH > r.height) {
        cssH = r.height;
        cssW = cssH / aspect;
      }
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      over.style.width = `${cssW}px`;
      over.style.height = `${cssH}px`;
      const w = Math.round(cssW * dpr);
      const h = Math.round(cssH * dpr);
      for (const c of [canvas, over, base, lit]) {
        c.width = w;
        c.height = h;
      }
      geo = { k: w / board.cols, ox: 0, oy: 0, dpr, w, h };
      tone = toneLayer(board, pal);
      paintBoard(
        base.getContext("2d")!,
        board,
        board.traces.slice(0, committed),
        geo,
        pal,
        false,
        tone,
      );
      if (done)
        paintBoard(
          lit.getContext("2d")!,
          board,
          board.traces,
          geo,
          pal,
          true,
          null,
        );
      const R = Math.round(120 * dpr);
      lens.width = lens.height = R * 2;
    };

    const finish = () => {
      if (!board) return;
      done = true;
      committed = board.traces.length;
      active = [];
      paintBoard(
        base.getContext("2d")!,
        board,
        board.traces,
        geo,
        pal,
        false,
        tone,
      );
      paintBoard(
        lit.getContext("2d")!,
        board,
        board.traces,
        geo,
        pal,
        true,
        null,
      );
      host.dataset.ready = "true";
      setBusy(false);
      if (!reduce) {
        const small = Math.min(innerWidth, innerHeight) < 600;
        flow = new Flow(
          board,
          board.traces.length > 400 ? (small ? 26 : 64) : small ? 14 : 30,
          rnd,
        );
      }
      dirty = true;
      kick();
    };

    const frame = (now: number) => {
      raf = 0;
      if (!board) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      clock += dt;
      const { k, ox, oy, dpr } = geo;
      const traces = board.traces;
      let moving = false;

      // Leaving: the finished board fades and shrinks a touch, then the next one routes in.
      if (leaving >= 0) {
        const q = Math.min(1, (clock - leaving) / OUT);
        octx.clearRect(0, 0, geo.w, geo.h);
        ctx.clearRect(0, 0, geo.w, geo.h);
        ctx.save();
        ctx.globalAlpha = 1 - q;
        const sc = 1 - 0.04 * q;
        ctx.translate((geo.w * (1 - sc)) / 2, (geo.h * (1 - sc)) / 2);
        ctx.scale(sc, sc);
        ctx.drawImage(base, 0, 0);
        ctx.restore();
        if (q >= 1 && next) {
          leaving = -1;
          begin(next);
          next = null;
          return;
        }
        if (alive && !document.hidden) raf = requestAnimationFrame(frame);
        return;
      }

      if (!done) {
        const bg = base.getContext("2d")!;
        const landed: Trace[] = [];
        active = active.filter((t) => {
          if (clock >= t.t0 + t.dur + POP) {
            landed.push(t);
            return false;
          }
          return true;
        });
        while (committed < traces.length && traces[committed].t0 <= clock)
          active.push(traces[committed++]);
        if (landed.length) {
          strokeTraces(bg, landed, geo, pal, false);
          for (const t of landed)
            for (const p of t.pads) drawPad(bg, t, p, geo, pal, false);
        }
        if (committed >= traces.length && active.length === 0) finish();
        else moving = true;
      }

      const repaint = !done || dirty;
      if (repaint) {
        ctx.clearRect(0, 0, geo.w, geo.h);
        ctx.drawImage(base, 0, 0);
      }

      if (!done) {
        const head = (t: Trace) =>
          t.len *
          (1 -
            Math.pow(1 - Math.min(1, Math.max(0, (clock - t.t0) / t.dur)), 2));
        strokeTraces(ctx, active, geo, pal, false, head);
        ctx.fillStyle = pal.brightPad;
        for (const t of active) {
          const l = head(t);
          for (const p of t.pads) {
            const since = clock - t.t0 - (p.at / (t.len || 1)) * t.dur;
            if (since <= 0) continue;
            const q = Math.min(1, since / POP);
            // Overshoot, then settle.
            const sc =
              q < 0.6 ? (q / 0.6) * 1.3 : 1.3 - ((q - 0.6) / 0.4) * 0.3;
            drawPad(ctx, t, p, geo, pal, false, sc);
          }
          if (l < t.len) {
            const [hx, hy] = pointAt(t, l);
            ctx.beginPath();
            ctx.arc(
              ox + hx * k,
              oy + hy * k,
              widthOf(t, geo) + 0.6 * dpr,
              0,
              Math.PI * 2,
            );
            ctx.fillStyle = pal.brightPad;
            ctx.fill();
          }
        }
      }

      if (flowing()) {
        flow!.step(dt);
        flow!.draw(
          octx,
          geo,
          { core: pal.flowCore, glow: pal.flowGlow, flash: pal.flowFlash },
          (t) => widthOf(t, geo),
          (g, t, a, b) => pathRange(g, t, a, b, k, ox, oy),
        );
        moving = true;
      } else if (done && reduce) octx.clearRect(0, 0, geo.w, geo.h);

      if (done && dirty && pointer) {
        const R = lens.width / 2;
        const g = lens.getContext("2d")!;
        const px = pointer.x * dpr;
        const py = pointer.y * dpr;
        g.globalCompositeOperation = "source-over";
        g.clearRect(0, 0, R * 2, R * 2);
        g.drawImage(lit, px - R, py - R, R * 2, R * 2, 0, 0, R * 2, R * 2);
        g.globalCompositeOperation = "destination-in";
        const grad = g.createRadialGradient(R, R, 0, R, R, R);
        grad.addColorStop(0, "rgba(0,0,0,1)");
        grad.addColorStop(0.45, "rgba(0,0,0,0.55)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, R * 2, R * 2);
        const halo = ctx.createRadialGradient(px, py, 0, px, py, R);
        halo.addColorStop(0, pal.glow);
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.fillRect(px - R, py - R, R * 2, R * 2);
        ctx.drawImage(lens, px - R, py - R);
      }
      dirty = false;

      if (moving && alive && !document.hidden)
        raf = requestAnimationFrame(frame);
      else last = 0;
    };

    const kick = () => {
      if (!raf && alive && !document.hidden) raf = requestAnimationFrame(frame);
    };

    /** Starts routing a board in from nothing. */
    const begin = (b: Board) => {
      if (!alive) return;
      board = b;
      committed = 0;
      active = [];
      flow = null;
      octx.clearRect(0, 0, over.width, over.height);
      done = false;
      clock = 0;
      last = 0;
      delete host.dataset.ready;
      pal = palette(host);
      layout();
      host.dataset.face = String(b.face);
      switching = false;
      if (reduce) {
        finish();
        frame(performance.now());
      } else kick();
    };

    /** Routes a view once, after a paint, and caches it. */
    const boardOf = (id: ViewId) =>
      new Promise<Board | null>((res) => {
        const hit = boards.get(id);
        if (hit) return res(hit);
        const view = VIEWS.find((v) => v.id === id)!;
        fetch(view.json)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
          .then((j) => {
            if (!alive) return res(null);
            if (j && Array.isArray(j.traces) && j.w > 0 && j.h > 0) {
              const b = fromBaked(j);
              boards.set(id, b);
              return res(b);
            }
            return traceImage(id, res);
          });
      });

    /** No precomputed geometry: route the photo at runtime, if there is one. */
    const traceImage = (id: ViewId, res: (b: Board | null) => void) =>
      imageOf(id).then((img) => {
        requestAnimationFrame(() =>
          setTimeout(() => {
            if (!alive) return res(null);
            let b: Board | null = null;
            try {
              if (img) b = route(fieldFromImage(img, COLS), true);
            } catch {
              b = null;
            }
            if (b) boards.set(id, b);
            res(b);
          }, 0),
        );
      });

    boardOf("front").then((b) => {
      if (!alive) return;
      if (!b) {
        // No photo: a plain board, and nothing to switch to.
        begin(route(fieldPlain(COLS), false));
        return;
      }
      begin(b);
      // Only offer the second view when it exists.
      fetch(VIEWS[1].json, { method: "HEAD" })
        .then((r) => r.ok || imageOf("profile").then((img) => !!img))
        .catch(() => false)
        .then((ok) => alive && setCanSwitch(ok));
    });

    api.current = {
      show: (id) => {
        if (switching || !alive) return;
        switching = true;
        setBusy(true);
        boardOf(id).then((b) => {
          if (!alive) return;
          if (!b) {
            switching = false;
            setCanSwitch(false);
            setBusy(false);
            return;
          }
          if (reduce) {
            begin(b);
            return;
          }
          // Land whatever is mid-route, then fade it out.
          if (board && !done) {
            committed = board.traces.length;
            paintBoard(
              base.getContext("2d")!,
              board,
              board.traces,
              geo,
              pal,
              false,
              tone,
            );
          }
          done = false;
          pointer = null;
          next = b;
          leaving = clock;
          cancelAnimationFrame(raf);
          raf = 0;
          kick();
        });
      },
    };

    const ro = new ResizeObserver(() => {
      if (!board) return;
      layout();
      dirty = true;
      kick();
    });
    ro.observe(host);

    const io = new IntersectionObserver(([e]) => {
      onscreen = e.isIntersecting;
      if (onscreen) kick();
    });
    io.observe(host);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = canvas.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      dirty = true;
      kick();
    };
    const onLeave = () => {
      pointer = null;
      dirty = true;
      kick();
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);

    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        last = 0;
      } else kick();
    };
    document.addEventListener("visibilitychange", onVis);

    const mo = new MutationObserver(() => {
      if (!board) return;
      pal = palette(host);
      layout();
      dirty = true;
      kick();
    });
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    return () => {
      alive = false;
      api.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const other: ViewId = view === "front" ? "profile" : "front";
  const go = (id: ViewId) => {
    if (!canSwitch || busy || id === view) return;
    setView(id);
    api.current?.show(id);
  };

  return (
    <div className={s.frame}>
      <div ref={wrap} className={s.board}>
        <div className={s.stack}>
          <canvas
            ref={cv}
            className={s.canvas}
            role={canSwitch ? "button" : "img"}
            tabIndex={canSwitch ? 0 : undefined}
            aria-label={
              canSwitch
                ? `Portrait of Gautham Sai routed as circuit traces, ${view} view. Switch to ${other} view`
                : "Portrait of Gautham Sai, routed as circuit board traces"
            }
            data-switch={canSwitch || undefined}
            onClick={() => go(other)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                go(other);
              }
            }}
          />
          <canvas ref={ov} className={s.overlay} aria-hidden="true" />
        </div>
      </div>
      {canSwitch ? (
        <div className={`mono ${s.views}`} role="group" aria-label="View">
          {VIEWS.map((v, i) => (
            <span key={v.id} className={s.viewItem}>
              {i > 0 ? <span aria-hidden="true">/</span> : null}
              <button
                type="button"
                aria-pressed={view === v.id}
                onClick={() => go(v.id)}
              >
                {v.id}
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
