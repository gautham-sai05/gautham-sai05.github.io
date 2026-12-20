'use client';

import { useEffect, useRef, useState } from 'react';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/** True when a fine pointer exists and motion is allowed. The palette asks the same question. */
export const canLightsOff = () =>
  matchMedia('(any-hover: hover) and (any-pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Lights off: the bench lamp goes out and a torch follows the pointer.
 * Also listens for the Konami code, which injects a short voltage glitch.
 */
export function LightsOff() {
  const [on, setOn] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const overlay = useRef<HTMLDivElement>(null);

  // palette command + Escape
  useEffect(() => {
    const toggle = () => setOn((v) => (v ? false : canLightsOff()));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOn(false);
    };
    window.addEventListener('lights:toggle', toggle);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('lights:toggle', toggle);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  // torch follows the pointer, one write per frame
  useEffect(() => {
    if (!on) return;
    document.documentElement.dataset.lights = 'off';
    let x = innerWidth / 2;
    let y = innerHeight / 3;
    let raf = 0;
    const paint = () => {
      raf = 0;
      overlay.current?.style.setProperty('--lx', `${x}px`);
      overlay.current?.style.setProperty('--ly', `${y}px`);
    };
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
      delete document.documentElement.dataset.lights;
    };
  }, [on]);

  // Konami code
  useEffect(() => {
    let i = 0;
    let timer = 0;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      i = k === KONAMI[i] ? i + 1 : k === KONAMI[0] ? 1 : 0;
      if (i < KONAMI.length) return;
      i = 0;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        document.body.classList.add('fx-glitch');
        setTimeout(() => document.body.classList.remove('fx-glitch'), 1000);
      }
      setToast('glitch injected. nothing skipped.');
      clearTimeout(timer);
      timer = window.setTimeout(() => setToast(null), 3200);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
    };
  }, []);

  return (
    <>
      <style>{css}</style>
      <div ref={overlay} className="fx-lights" data-on={on || undefined} aria-hidden="true" />
      <p role="status" className="sr-only">
        {on ? 'Lights off. Press Escape to turn them back on.' : ''}
      </p>
      <div
        role="status"
        className="mono pointer-events-none fixed bottom-16 left-1/2 z-[60] -translate-x-1/2 rounded-[6px] border border-black/40 bg-[var(--scope-bg)] px-4 py-2.5 text-[0.9375rem] text-[var(--scope-ink)] shadow-[var(--shadow-2)] transition-opacity duration-300"
        style={{ opacity: toast ? 1 : 0 }}
      >
        <span className="mr-2 text-[var(--ch-uart)]">VDD</span>
        {toast ?? ''}
      </div>
    </>
  );
}

const css = `
.fx-lights {
  position: fixed; inset: 0; z-index: 55; pointer-events: none;
  background: rgba(4, 6, 8, 0.93);
  -webkit-mask-image: radial-gradient(circle 190px at var(--lx, 50%) var(--ly, 33%), transparent 0, transparent 55%, #000 100%);
  mask-image: radial-gradient(circle 190px at var(--lx, 50%) var(--ly, 33%), transparent 0, transparent 55%, #000 100%);
  opacity: 0; visibility: hidden;
  transition: opacity 400ms ease, visibility 0s linear 400ms;
}
.fx-lights[data-on] { opacity: 1; visibility: visible; transition: opacity 400ms ease; }
body.fx-glitch #main, body.fx-glitch header { animation: fx-glitch 1s steps(1, end) both; }
@keyframes fx-glitch {
  0%   { transform: none; clip-path: none; }
  12%  { transform: translate3d(-6px, 0, 0); clip-path: inset(6% 0 18% 0); }
  20%  { transform: translate3d(4px, 1px, 0); clip-path: none; }
  34%  { transform: translate3d(0, 0, 0) skewX(-1.5deg); clip-path: inset(0 0 24% 0); }
  46%  { transform: translate3d(3px, -1px, 0); clip-path: none; opacity: 0.85; }
  62%  { transform: translate3d(-2px, 0, 0); opacity: 1; }
  78%  { transform: translate3d(1px, 0, 0); clip-path: none; }
  100% { transform: none; clip-path: none; }
}
@media (prefers-reduced-motion: reduce) {
  .fx-lights { display: none; }
  body.fx-glitch #main, body.fx-glitch header { animation: none; }
}
`;
