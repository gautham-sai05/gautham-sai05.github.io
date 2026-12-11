'use client';

import { useEffect, useMemo, useRef } from 'react';
import { mulberry32 } from '@/lib/signals';

/**
 * Background copper: routed traces with 45° bends and vias, drawn faintly.
 * A second, copper-coloured copy is revealed only around the pointer, so the
 * traces "light up" where you probe. The layer drifts with pointer and scroll
 * (transform only) and stops listening when the hero is off screen.
 */
const W = 1600;
const H = 1000;

function route(seed: number) {
  const r = mulberry32(seed);
  const lines: string[] = [];
  const vias: [number, number][] = [];
  for (let i = 0; i < 26; i++) {
    let x = r() < 0.5 ? -20 : W + 20;
    let y = 40 + r() * (H - 80);
    const dir = x < 0 ? 1 : -1;
    let d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
    const segs = 2 + Math.floor(r() * 3);
    for (let s = 0; s < segs; s++) {
      const run = 80 + r() * 260;
      x += dir * run;
      d += `H${x.toFixed(0)}`;
      const diag = (r() - 0.5) * 220;
      x += dir * Math.abs(diag);
      y += diag;
      d += `L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    x += dir * (60 + r() * 140);
    d += `H${x.toFixed(0)}`;
    lines.push(d);
    vias.push([x, y]);
  }
  return { lines, vias };
}

export function ParallaxTraces() {
  const wrap = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const { lines, vias } = useMemo(() => route(2005), []);

  useEffect(() => {
    const el = wrap.current;
    const ly = layer.current;
    if (!el || !ly) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let visible = true;
    let raf = 0;
    let px = 0;
    let py = 0;
    const apply = () => {
      raf = 0;
      const sy = window.scrollY;
      ly.style.transform = `translate3d(${px * -14}px, ${py * -10 + sy * 0.18}px, 0)`;
    };
    const queue = () => {
      if (!raf && visible) raf = requestAnimationFrame(apply);
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      px = (e.clientX - r.left) / r.width - 0.5;
      py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
      queue();
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', queue, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', queue);
      cancelAnimationFrame(raf);
    };
  }, []);

  const svg = (stroke: string, opacity: number) => (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <g fill="none" stroke={stroke} strokeWidth="2" strokeLinejoin="round" opacity={opacity}>
        {lines.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g fill="var(--bg)" stroke={stroke} strokeWidth="2" opacity={opacity}>
        {vias.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="5" />
        ))}
      </g>
    </svg>
  );

  return (
    <div ref={wrap} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div ref={layer} className="absolute -inset-10 will-change-transform">
        {svg('var(--rule)', 0.75)}
        <div
          className="absolute inset-0 hidden pointer-fine:block"
          style={{
            WebkitMaskImage: 'radial-gradient(circle 220px at var(--mx, -999px) var(--my, -999px), #000 0%, transparent 100%)',
            maskImage: 'radial-gradient(circle 220px at var(--mx, -999px) var(--my, -999px), #000 0%, transparent 100%)',
          }}
        >
          {svg('var(--copper)', 1)}
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-[var(--bg)]" />
    </div>
  );
}
