'use client';

import { useEffect } from 'react';

const SELECTOR = '[data-magnetic]';
const RADIUS = 60;
const MAX_SHIFT = 6;
const PRESS_SCALE = 0.97;
const STIFFNESS = 480;
const DAMPING = 32;
const REFRESH_MS = 1000;
const EPS = 0.01;

type Body = {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  s: number;
  vs: number;
  ts: number;
  origTranslate: string;
  origScale: string;
};

function install(magnetic: boolean): () => void {
  const bodies = new Map<HTMLElement, Body>();
  let cache: HTMLElement[] = [];
  let lastRefresh = -Infinity;
  let raf = 0;
  let lastT = 0;

  const getBody = (el: HTMLElement): Body => {
    let b = bodies.get(el);
    if (!b) {
      b = {
        el,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        s: 1,
        vs: 0,
        ts: 1,
        origTranslate: el.style.translate,
        origScale: el.style.scale,
      };
      bodies.set(el, b);
    }
    return b;
  };

  const release = (b: Body): void => {
    b.el.style.translate = b.origTranslate;
    b.el.style.scale = b.origScale;
    bodies.delete(b.el);
  };

  const step = (now: number): void => {
    const dt = Math.min(0.032, (now - lastT) / 1000 || 0.016);
    lastT = now;
    for (const b of bodies.values()) {
      if (!b.el.isConnected) {
        release(b);
        continue;
      }
      b.vx += (STIFFNESS * (b.tx - b.x) - DAMPING * b.vx) * dt;
      b.vy += (STIFFNESS * (b.ty - b.y) - DAMPING * b.vy) * dt;
      b.vs += (STIFFNESS * (b.ts - b.s) - DAMPING * b.vs) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.s += b.vs * dt;

      const idle =
        b.tx === 0 &&
        b.ty === 0 &&
        b.ts === 1 &&
        Math.abs(b.x) < EPS &&
        Math.abs(b.y) < EPS &&
        Math.abs(b.vx) < EPS &&
        Math.abs(b.vy) < EPS &&
        Math.abs(b.s - 1) < EPS / 100 &&
        Math.abs(b.vs) < EPS;

      if (idle) {
        release(b);
        continue;
      }
      b.el.style.translate = `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`;
      b.el.style.scale = b.s.toFixed(4);
    }
    raf = bodies.size > 0 ? requestAnimationFrame(step) : 0;
  };

  const kick = (): void => {
    if (raf === 0) {
      lastT = performance.now();
      raf = requestAnimationFrame(step);
    }
  };

  const onMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now();
    if (now - lastRefresh > REFRESH_MS) {
      cache = Array.from(document.querySelectorAll<HTMLElement>(SELECTOR));
      lastRefresh = now;
    }
    const px = e.clientX;
    const py = e.clientY;
    let touched = false;

    for (const el of cache) {
      const existing = bodies.get(el);
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const ox = existing ? existing.x : 0;
      const oy = existing ? existing.y : 0;
      const left = r.left - ox;
      const top = r.top - oy;
      const right = left + r.width;
      const bottom = top + r.height;
      const dx = Math.max(left - px, 0, px - right);
      const dy = Math.max(top - py, 0, py - bottom);
      const near = dx * dx + dy * dy <= RADIUS * RADIUS;

      if (near) {
        const cx = left + r.width / 2;
        const cy = top + r.height / 2;
        const reachX = r.width / 2 + RADIUS;
        const reachY = r.height / 2 + RADIUS;
        const b = getBody(el);
        b.tx = Math.max(-1, Math.min(1, (px - cx) / reachX)) * MAX_SHIFT;
        b.ty = Math.max(-1, Math.min(1, (py - cy) / reachY)) * MAX_SHIFT;
        touched = true;
      } else if (existing && (existing.tx !== 0 || existing.ty !== 0)) {
        existing.tx = 0;
        existing.ty = 0;
        touched = true;
      }
    }
    if (touched) kick();
  };

  const onLeaveWindow = (): void => {
    for (const b of bodies.values()) {
      b.tx = 0;
      b.ty = 0;
    }
    if (bodies.size > 0) kick();
  };

  const onDown = (e: PointerEvent): void => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const el = target.closest<HTMLElement>(SELECTOR);
    if (!el) return;
    getBody(el).ts = PRESS_SCALE;
    kick();
  };

  const onUp = (): void => {
    for (const b of bodies.values()) b.ts = 1;
    if (bodies.size > 0) kick();
  };

  if (magnetic) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeaveWindow);
  }
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  window.addEventListener('blur', onUp);

  return () => {
    window.removeEventListener('pointermove', onMove);
    document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('blur', onUp);
    if (raf !== 0) cancelAnimationFrame(raf);
    raf = 0;
    for (const b of Array.from(bodies.values())) release(b);
    cache = [];
  };
}

export function MagneticLayer(): null {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    let teardown: (() => void) | null = null;

    const apply = (): void => {
      teardown?.();
      teardown = reduce.matches ? null : install(fine.matches);
    };

    apply();
    reduce.addEventListener('change', apply);
    fine.addEventListener('change', apply);
    return () => {
      reduce.removeEventListener('change', apply);
      fine.removeEventListener('change', apply);
      teardown?.();
      teardown = null;
    };
  }, []);

  return null;
}

export default MagneticLayer;
