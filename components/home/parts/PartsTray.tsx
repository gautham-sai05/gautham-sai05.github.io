'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import { World, makeBody, STEP } from './physics';
import type { Body } from './physics';
import { PARTS } from './parts';
import type { PartDef } from './parts';
import s from './PartsTray.module.css';

type Layout = { w: number; h: number; scale: number; defs: PartDef[] };

const RES_ID = 'r120';

function pickLayout(w: number, h: number): Layout {
  const tier = w < 560 ? 1 : w < 900 ? 2 : 3;
  const scale = w < 560 ? 0.84 : w < 900 ? 0.92 : 1;
  return { w, h, scale, defs: PARTS.filter((p) => p.tier <= tier) };
}

/** Where the CANH/CANL pads sit, in tray pixels. */
function padGeometry(l: Layout) {
  const cx = l.w - 84 * l.scale;
  const half = 28 * l.scale;
  return { cx, left: cx - half, right: cx + half, zone: 170 * l.scale };
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function halfX(b: Body) {
  if (b.shape.kind === 'circle') return b.shape.r;
  return Math.abs(Math.cos(b.a)) * b.shape.hw + Math.abs(Math.sin(b.a)) * b.shape.hh;
}
function halfY(b: Body) {
  if (b.shape.kind === 'circle') return b.shape.r;
  return Math.abs(Math.sin(b.a)) * b.shape.hw + Math.abs(Math.cos(b.a)) * b.shape.hh;
}

/**
 * Drop the parts in and run the simulation to rest off screen, so the visitor
 * only ever sees a settled tray. "tidy" drops them flat, widest first.
 */
function settle(l: Layout, mode: 'loose' | 'tidy'): World {
  // Settle in a narrower box so the CANH/CANL pads start clear.
  const usable = Math.max(120, l.w - padGeometry(l).zone);
  const world = new World(usable, l.h);
  const rand = rng(mode === 'loose' ? 0x5eed + Math.round(l.w) : 7);
  const order = l.defs.map((d, i) => ({ d, i }));
  if (mode === 'tidy') order.sort((p, q) => q.d.w - p.d.w);
  else order.sort(() => rand() - 0.5);

  const bodies: Body[] = new Array(l.defs.length);
  let cursor = 8;
  const queue = order.map(({ d, i }) => {
    const w = d.w * l.scale;
    const h = d.h * l.scale;
    let x: number;
    let a = 0;
    if (mode === 'tidy') {
      // Tall parts lie down; a tidy tray has nothing standing on end.
      const flat = h > w;
      if (flat) a = Math.PI / 2;
      const span = flat ? h : w;
      if (cursor + span > usable) cursor = 8;
      x = cursor + span / 2;
      cursor += span + 10;
    } else {
      x = 12 + w / 2 + rand() * Math.max(1, usable - w - 24);
      a = (rand() - 0.5) * 1.2;
    }
    const y = Math.min(Math.max(h, 40) + (mode === 'tidy' ? 0 : rand() * 30), l.h - h);
    const shape = d.kind === 'circle' ? ({ kind: 'circle', r: w / 2 } as const) : ({ kind: 'box', hw: w / 2, hh: h / 2 } as const);
    const body = makeBody(shape, x, y, a, { density: d.density, friction: d.friction, restitution: d.restitution });
    bodies[i] = body;
    return body;
  });

  let steps = 0;
  let next = 0;
  while (steps < 2400) {
    if (next < queue.length && steps % 14 === 0) {
      world.bodies.push(queue[next++]);
      world.wake();
    }
    world.step(STEP);
    steps++;
    if (next >= queue.length && world.asleep) break;
  }
  const out = new World(l.w, l.h);
  out.bodies = bodies;
  out.freeze();
  return out;
}

export function PartsTray() {
  const trayRef = useRef<HTMLDivElement>(null);
  const partEls = useRef<(HTMLDivElement | null)[]>([]);
  const shadowEls = useRef<(HTMLDivElement | null)[]>([]);
  const worldRef = useRef<World | null>(null);
  const lift = useRef<number[]>([]);
  const held = useRef<{ i: number; pointer: number; ox: number; oy: number } | null>(null);
  const raf = useRef(0);
  const last = useRef(0);
  const acc = useRef(0);
  const visible = useRef(false);
  const reduced = useRef(false);
  const tidyTimer = useRef<number | undefined>(undefined);
  const onPads = useRef(false);

  const [layout, setLayout] = useState<Layout | null>(null);
  const [ready, setReady] = useState(false);
  const [terminated, setTerminated] = useState(false);
  const [focusIdx, setFocusIdx] = useState(-1);
  const [tidying, setTidying] = useState(false);
  const [keysHint, setKeysHint] = useState(false);

  const layoutRef = useRef<Layout | null>(null);
  layoutRef.current = layout;

  const render = useCallback(() => {
    const world = worldRef.current;
    const l = layoutRef.current;
    if (!world || !l) return;
    world.bodies.forEach((b, i) => {
      const d = l.defs[i];
      const el = partEls.current[i];
      const sh = shadowEls.current[i];
      if (!el || !sh || !d) return;
      const w = d.w * l.scale;
      const h = d.h * l.scale;
      const k = lift.current[i] ?? 0;
      const tx = b.x - w / 2;
      const ty = b.y - h / 2;
      el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) rotate(${b.a.toFixed(4)}rad) scale(${(1 + 0.06 * k).toFixed(4)})`;
      sh.style.transform = `translate3d(${(tx + 1.5 + 9 * k).toFixed(2)}px, ${(ty + 2.5 + 16 * k).toFixed(2)}px, 0) rotate(${b.a.toFixed(4)}rad) scale(${(1 + 0.04 * k).toFixed(4)})`;
      sh.style.opacity = (0.8 - 0.4 * k).toFixed(3);
    });
  }, []);

  /** Is the resistor lying across both pads? Snaps it home when close. */
  const checkPads = useCallback(() => {
    const world = worldRef.current;
    const l = layoutRef.current;
    if (!world || !l) return;
    const i = l.defs.findIndex((d) => d.id === RES_ID);
    const b = world.bodies[i];
    if (!b) return;
    const pad = padGeometry(l);
    const restY = l.h - (l.defs[i].h * l.scale) / 2;
    let a = b.a % Math.PI;
    if (a > Math.PI / 2) a -= Math.PI;
    if (a < -Math.PI / 2) a += Math.PI;
    const isHeld = held.current?.i === i;
    const on = !isHeld && Math.abs(b.x - pad.cx) < 24 * l.scale && Math.abs(b.y - restY) < 14 * l.scale && Math.abs(a) < 0.35;
    if (on) {
      const da = Math.round(b.a / Math.PI) * Math.PI - b.a;
      if (Math.abs(b.x - pad.cx) > 0.2 || Math.abs(b.y - restY) > 0.2 || Math.abs(da) > 0.002) {
        b.x = pad.cx;
        b.y = restY;
        b.a += da;
        b.vx = b.vy = b.w = 0;
      }
    }
    if (on !== onPads.current) {
      onPads.current = on;
      setTerminated(on);
    }
  }, []);

  const tick = useCallback(
    (t: number) => {
      raf.current = 0;
      const world = worldRef.current;
      if (!world) return;
      const dt = Math.min(0.05, Math.max(0, (t - last.current) / 1000));
      last.current = t;
      if (!reduced.current) {
        acc.current += dt;
        let n = 0;
        while (acc.current >= STEP && n < 8) {
          world.step(STEP);
          acc.current -= STEP;
          n++;
        }
        if (n === 8) acc.current = 0;
      }
      let moving = false;
      const h = held.current;
      for (let i = 0; i < world.bodies.length; i++) {
        const target = h?.i === i ? 1 : 0;
        const cur = lift.current[i] ?? 0;
        const next = reduced.current ? target : cur + (target - cur) * 0.22;
        lift.current[i] = Math.abs(next - target) < 0.004 ? target : next;
        if (lift.current[i] !== target) moving = true;
      }
      checkPads();
      render();
      const run = visible.current && !document.hidden && (!!h || moving || (!reduced.current && !world.asleep));
      if (run) raf.current = requestAnimationFrame(tick);
    },
    [checkPads, render],
  );

  const kick = useCallback(() => {
    if (raf.current || !visible.current || document.hidden || !worldRef.current) return;
    last.current = performance.now();
    acc.current = 0;
    raf.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => {
    const el = trayRef.current;
    if (!el) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reduced.current = mq.matches;
    const onMq = () => (reduced.current = mq.matches);
    mq.addEventListener('change', onMq);

    let lastW = 0;
    let lastH = 0;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (Math.abs(w - lastW) < 2 && Math.abs(h - lastH) < 2) return;
      lastW = w;
      lastH = h;
      setLayout(pickLayout(w, h));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    measure();

    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      if (e.isIntersecting) kick();
    });
    io.observe(el);
    const onVis = () => {
      if (!document.hidden) kick();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      mq.removeEventListener('change', onMq);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      cancelAnimationFrame(raf.current);
      raf.current = 0;
      window.clearTimeout(tidyTimer.current);
    };
  }, [kick]);

  useLayoutEffect(() => {
    if (!layout) return;
    worldRef.current = settle(layout, 'loose');
    lift.current = layout.defs.map(() => 0);
    held.current = null;
    onPads.current = false;
    setTerminated(false);
    setFocusIdx((f) => (f >= 0 && f < layout.defs.length ? f : layout.defs.findIndex((d) => d.id === RES_ID)));
    render();
    setReady(true);
  }, [layout, render]);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = trayRef.current!.getBoundingClientRect();
    return [e.clientX - r.left - 1, e.clientY - r.top - 1] as const;
  };

  function stopTidy() {
    window.clearTimeout(tidyTimer.current);
    setTidying(false);
  }

  const onPointerDown = (i: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const world = worldRef.current;
    if (!world || held.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (tidying) stopTidy();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus({ preventScroll: true });
    setFocusIdx(i);
    const [x, y] = local(e);
    const b = world.bodies[i];
    held.current = { i, pointer: e.pointerId, ox: x - b.x, oy: y - b.y };
    e.currentTarget.dataset.held = 'true';
    if (!reduced.current) world.startGrab(b, x, y);
    kick();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const h = held.current;
    const world = worldRef.current;
    if (!h || !world || h.pointer !== e.pointerId) return;
    const [x, y] = local(e);
    if (reduced.current) {
      const b = world.bodies[h.i];
      b.x = Math.min(world.width - halfX(b), Math.max(halfX(b), x - h.ox));
      b.y = Math.min(world.height - halfY(b), Math.max(halfY(b), y - h.oy));
    } else world.moveGrab(x, y);
    kick();
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const h = held.current;
    if (!h || h.pointer !== e.pointerId) return;
    held.current = null;
    delete e.currentTarget.dataset.held;
    worldRef.current?.endGrab();
    kick();
  };

  const onKeyDown = (i: number) => (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const world = worldRef.current;
    const l = layoutRef.current;
    if (!world || !l) return;
    const n = l.defs.length;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      const j = (i + (e.shiftKey ? n - 1 : 1)) % n;
      setFocusIdx(j);
      partEls.current[j]?.focus();
      return;
    }
    const step = (e.shiftKey ? 32 : 8) * l.scale;
    const d = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, number[]>)[e.key];
    if (!d) return;
    e.preventDefault();
    if (tidying) stopTidy();
    const b = world.bodies[i];
    b.x = Math.min(world.width - halfX(b), Math.max(halfX(b), b.x + d[0]));
    b.y = Math.min(world.height - halfY(b), Math.max(halfY(b), b.y + d[1]));
    b.vx = b.vy = b.w = 0;
    if (!reduced.current) world.wake();
    checkPads();
    render();
    kick();
  };

  const tidy = () => {
    const l = layoutRef.current;
    const old = worldRef.current;
    if (!l || !old) return;
    held.current = null;
    old.endGrab();
    const fresh = settle(l, 'tidy');
    // Unwind the angles first so the transition takes the short way round.
    old.bodies.forEach((b, i) => {
      const target = fresh.bodies[i].a;
      b.a = target + ((((b.a - target) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
    });
    lift.current = l.defs.map(() => 0);
    render();
    const swap = () => {
      worldRef.current = fresh;
      onPads.current = false;
      setTerminated(false);
      render();
    };
    if (reduced.current) {
      swap();
      return;
    }
    void trayRef.current?.offsetWidth;
    setTidying(true);
    requestAnimationFrame(() => {
      swap();
      window.clearTimeout(tidyTimer.current);
      tidyTimer.current = window.setTimeout(() => setTidying(false), 620);
    });
  };

  const pad = layout ? padGeometry(layout) : null;
  const focusDef = layout && focusIdx >= 0 ? layout.defs[focusIdx] : null;

  return (
    <div className={s.wrap}>
      <div className={s.bar}>
        <p className={s.caption}>Loose parts. Drag them.</p>
        <p className={`mono ${s.readout}`} data-on={terminated} aria-live="polite">
          <span className="led" data-on={terminated} aria-hidden="true" />
          {terminated ? 'bus terminated, 60 Ω' : 'CANH–CANL 120 Ω, this end open'}
        </p>
        <button type="button" className={`mono ${s.tidy}`} onClick={tidy}>
          Tidy up
        </button>
      </div>

      <div ref={trayRef} className={s.tray} data-ready={ready} data-tidy={tidying} role="group" aria-label="Parts tray" aria-describedby="parts-tray-desc">
        <p id="parts-tray-desc" className={s.srOnly}>
          A tray of loose electronic parts that can be moved around. Lay the 120 ohm resistor across the CANH and CANL pads at the bottom right to terminate the bus. With the keyboard, arrow keys move the selected part and space selects the next one.
        </p>

        <div className={s.layer} aria-hidden="true">
          <span className={`mono ${s.silk}`}>TRAY 01 / LOOSE PARTS</span>
          {pad && layout ? (
            <div className={s.pads} data-on={terminated} style={{ left: 0, right: 0, height: 60 }}>
              <span className={s.footprint} style={{ left: pad.left - 14 * layout.scale, width: pad.right - pad.left + 28 * layout.scale }} />
              <span className={s.pad} style={{ left: pad.left }} />
              <span className={s.pad} style={{ left: pad.right }} />
              <span className={`mono ${s.padLabel}`} style={{ left: pad.left - 24 * layout.scale }}>
                CANH
              </span>
              <span className={`mono ${s.padLabel}`} style={{ left: pad.right + 24 * layout.scale }}>
                CANL
              </span>
              <span className={`mono ${s.busLed}`} style={{ left: pad.cx }}>
                <span className="led" data-on={terminated} />
                BUS · R1 120R
              </span>
            </div>
          ) : null}
          {layout?.defs.map((d, i) => (
            <div
              key={d.id}
              ref={(el) => {
                shadowEls.current[i] = el;
              }}
              className={s.shadow}
              style={{ width: d.w * layout.scale, height: d.h * layout.scale, borderRadius: d.round * layout.scale }}
            />
          ))}
        </div>

        <div className={s.layer} style={{ pointerEvents: 'none' }}>
          {layout?.defs.map((d, i) => {
            const Art = d.art;
            return (
              <div
                key={d.id}
                ref={(el) => {
                  partEls.current[i] = el;
                }}
                className={s.part}
                style={{ width: d.w * layout.scale, height: d.h * layout.scale, pointerEvents: 'auto', borderRadius: d.kind === 'circle' ? '50%' : undefined }}
                role="button"
                aria-roledescription="movable part"
                aria-label={d.name}
                tabIndex={i === focusIdx ? 0 : -1}
                onPointerDown={onPointerDown(i)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                onLostPointerCapture={onPointerUp}
                onKeyDown={onKeyDown(i)}
                onFocus={() => {
                  setFocusIdx(i);
                  setKeysHint(true);
                }}
                onBlur={() => setKeysHint(false)}
              >
                <div aria-hidden="true" style={{ width: '100%', height: '100%' }}>
                  <Art />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className={`mono ${s.keys}`} aria-hidden="true">
        {keysHint && focusDef ? `${focusDef.name}: arrow keys move it, shift for bigger steps, space for the next part` : ''}
      </p>
    </div>
  );
}
