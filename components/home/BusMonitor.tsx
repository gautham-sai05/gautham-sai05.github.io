'use client';

import { useEffect, useRef, useState } from 'react';
import { useOnScreen } from '@/components/ui/Reveal';

/**
 * A simulated candump of the CAN toolkit's bus: ECU A sends rpm=<value> on
 * 0x12 as the potentiometer drifts. "Inject" puts a tool-node frame on 0x1,
 * which wins arbitration over 0x12. Runs only while on screen.
 */
type Line = { id: number; can: string; data: string; ascii: string; hot?: boolean };

const hexOf = (s: string) => [...s].map((c) => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join(' ');

export function BusMonitor() {
  const [lines, setLines] = useState<Line[]>([]);
  const seq = useRef(0);
  const rpm = useRef(805);
  const running = useRef(false);

  const push = (l: Omit<Line, 'id'>) => setLines((prev) => [...prev.slice(-6), { ...l, id: seq.current++ }]);

  const ref = useOnScreen<HTMLDivElement>((v) => (running.current = v));

  useEffect(() => {
    const first = `rpm=${rpm.current}`;
    setLines([{ id: seq.current++, can: '012', data: hexOf(first), ascii: first }]);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      if (!running.current) return;
      rpm.current = Math.max(600, Math.min(990, rpm.current + Math.round((Math.random() - 0.5) * 40)));
      const s = `rpm=${rpm.current}`;
      push({ can: '012', data: hexOf(s), ascii: s });
    }, 1100);
    return () => clearInterval(t);
  }, []);

  const inject = () => {
    for (let i = 0; i < 3; i++) setTimeout(() => push({ can: '001', data: 'FF FF FF FF FF FF FF FF', ascii: 'flood', hot: true }), i * 90);
  };

  return (
    <div ref={ref} className="overflow-hidden rounded-[8px] border border-black/40 bg-[var(--scope-bg)] text-[var(--scope-ink)] shadow-[var(--shadow-2)]">
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-2">
        <span className="led" data-on="true" data-blink="true" style={{ background: 'var(--ch-can)' }} aria-hidden="true" />
        <span className="mono text-[0.7rem]">candump can0</span>
        <span className="mono text-[0.62rem] text-[var(--scope-ink-2)]">simulated</span>
        <button
          type="button"
          onClick={inject}
          className="mono ml-auto min-h-8 rounded border border-[var(--ch-sig)] px-2.5 text-[0.68rem] text-[var(--ch-sig)] transition-[background-color,color,transform] hover:bg-[var(--ch-sig)] hover:text-black active:scale-95"
        >
          inject 0x001
        </button>
      </div>
      <ol className="mono h-[11.5rem] space-y-1 overflow-hidden px-4 py-3 text-[0.68rem] leading-[1.35rem] sm:text-[0.72rem]" aria-label="Simulated CAN traffic">
        {lines.map((l) => (
          <li key={l.id} className="bus-line flex gap-3 whitespace-nowrap" style={{ color: l.hot ? 'var(--ch-sig)' : undefined }}>
            <span className="text-[var(--scope-ink-2)]">can0</span>
            <span>{l.can}</span>
            <span className="text-[var(--scope-ink-2)]">[{l.data.split(' ').length}]</span>
            <span className="hidden sm:inline">{l.data}</span>
            <span className="ml-auto" style={{ color: l.hot ? undefined : 'var(--ch-can)' }}>
              {l.ascii}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
