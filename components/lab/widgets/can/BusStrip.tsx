'use client';

import { useImperativeHandle, useMemo, useRef, type Ref } from 'react';
import { NODE_NAME, type NodeId } from './engine';
import { hex3, printable, type WireBit } from './frame';
import { ERROR_COLOR, NODE_COLOR } from './ui';

export type StripApi = { setProgress: (p: number, active: boolean) => void };

export type StripSegment = {
  key: string;
  kind: 'frame' | 'error';
  txers: NodeId[];
  id: number;
  data: number[];
  bits: WireBit[];
  spoofed: boolean;
};

/** Tap positions on the bus, as fractions of its length. */
export const TAP: Record<NodeId, number> = { A: 1 / 6, T: 1 / 2, B: 5 / 6 };
const W = 1000;

function diffPath(bits: WireBit[], bw: number) {
  // Differential voltage: dominant (0) is driven high, recessive (1) is ~0 V.
  let d = '';
  let prev = -1;
  bits.forEach((b, i) => {
    const y = b.bit === 0 ? 3 : 17;
    const x = i * bw;
    if (i === 0) d += `M0 17 H${x} V${y}`;
    else if (y !== prev) d += ` H${x} V${y}`;
    prev = y;
  });
  return `${d} H${bits.length * bw}`;
}

/**
 * The shared CANH/CANL pair with three taps, and a lane above it showing the
 * differential waveform of the frame on the wire. Progress is written
 * imperatively by the parent's animation loop (no React render per frame).
 */
export function BusStrip({ seg, apiRef, reduced }: { seg: StripSegment | null; apiRef: Ref<StripApi>; reduced: boolean }) {
  const litH = useRef<SVGLineElement>(null);
  const litL = useRef<SVGLineElement>(null);
  const frontA = useRef<SVGLineElement>(null);
  const frontB = useRef<SVGLineElement>(null);
  const lit = useRef<SVGGElement>(null);
  const clip = useRef<SVGRectElement>(null);
  const bitText = useRef<HTMLSpanElement>(null);

  const src: NodeId = seg ? (seg.txers.includes('A') ? 'A' : 'T') : 'A';
  const color = !seg ? 'var(--scope-ink-2)' : seg.kind === 'error' ? ERROR_COLOR : NODE_COLOR[src];
  const n = seg?.bits.length ?? 1;
  const bw = 10;
  const path = useMemo(() => (seg ? diffPath(seg.bits, bw) : ''), [seg]);

  useImperativeHandle(
    apiRef,
    () => ({
      setProgress(p, active) {
        const q = reduced ? (active ? 1 : 0) : p;
        const x0 = TAP[src] * W;
        const left = x0 - q * x0;
        const right = x0 + q * (W - x0);
        for (const el of [litH.current, litL.current]) {
          el?.setAttribute('x1', left.toFixed(1));
          el?.setAttribute('x2', right.toFixed(1));
        }
        frontA.current?.setAttribute('transform', `translate(${left.toFixed(1)} 0)`);
        frontB.current?.setAttribute('transform', `translate(${right.toFixed(1)} 0)`);
        if (lit.current) lit.current.style.opacity = active ? '1' : '0';
        const shown = reduced || !active ? n : Math.round(p * n);
        clip.current?.setAttribute('width', String(shown * bw));
        if (bitText.current) bitText.current.textContent = active ? `bit ${Math.min(n, Math.max(1, Math.ceil(p * n)))}/${n}` : `${n} bits`;
      },
    }),
    [src, n, reduced],
  );

  const label = seg
    ? seg.kind === 'error'
      ? `error frame, 0x${hex3(seg.id)}`
      : `${hex3(seg.id)} [${seg.data.length}] ${printable(seg.data)}`
    : 'bus idle';

  return (
    <div className="rounded-[4px] border border-[var(--scope-grid)]">
      {/* Waveform lane */}
      <div className="flex items-center gap-3 border-b border-[var(--scope-grid)] px-3 py-1.5">
        <span className="mono w-14 shrink-0 text-[0.62rem] leading-tight text-[var(--scope-ink-2)]">
          V<sub>diff</sub>
          <br />
          dom. high
        </span>
        <div className="relative h-7 min-w-0 flex-1">
          {seg ? (
            <svg viewBox={`0 0 ${n * bw} 20`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <clipPath id={`can-clip-${seg.key}`}>
                  <rect ref={clip} x="0" y="-2" width={reduced ? n * bw : 0} height="24" />
                </clipPath>
              </defs>
              <path d={path} fill="none" stroke="var(--scope-grid)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              <path d={path} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" clipPath={`url(#can-clip-${seg.key})`} />
            </svg>
          ) : (
            <div className="absolute inset-x-0 bottom-[15%] h-px bg-[var(--scope-grid)]" />
          )}
        </div>
      </div>
      <div className="mono flex items-center gap-2 border-b border-[var(--scope-grid)] px-3 py-1 text-[0.66rem]">
        {seg ? <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: color }} aria-hidden="true" /> : null}
        <span className="min-w-0 truncate" style={{ color: seg ? color : 'var(--scope-ink-2)' }}>
          {label}
        </span>
        {seg && seg.kind === 'frame' ? (
          <span className="shrink-0 text-[var(--scope-ink-2)]">
            from {seg.txers.map((t) => NODE_NAME[t]).join(' + ')}
            {seg.spoofed ? <span className="text-[var(--ch-sig)]"> (spoofed 0x012)</span> : null}
          </span>
        ) : null}
        <span ref={bitText} className="tnum ml-auto shrink-0 text-[var(--scope-ink-2)]" />
      </div>

      {/* Bus pair with taps */}
      <div className="relative h-[4.5rem]">
        <svg viewBox={`0 0 ${W} 60`} preserveAspectRatio="none" className="absolute inset-x-0 top-6 h-9 w-full" aria-hidden="true">
          {(['A', 'T', 'B'] as NodeId[]).map((id) => (
            <line key={id} x1={TAP[id] * W} x2={TAP[id] * W} y1="0" y2="44" stroke="var(--scope-ink-2)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.6" />
          ))}
          <line x1="4" x2={W - 4} y1="22" y2="22" stroke="var(--scope-ink-2)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity="0.55" />
          <line x1="4" x2={W - 4} y1="44" y2="44" stroke="var(--scope-ink-2)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" opacity="0.55" />
          {/* 120 ohm terminators */}
          <rect x="0" y="22" width="8" height="22" fill="none" stroke="var(--scope-ink-2)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.6" />
          <rect x={W - 8} y="22" width="8" height="22" fill="none" stroke="var(--scope-ink-2)" strokeWidth="1" vectorEffect="non-scaling-stroke" opacity="0.6" />
          <g ref={lit} style={{ opacity: 0, transition: reduced ? undefined : 'opacity 220ms ease-out' }}>
            <line ref={litH} y1="22" y2="22" x1={TAP[src] * W} x2={TAP[src] * W} stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            <line ref={litL} y1="44" y2="44" x1={TAP[src] * W} x2={TAP[src] * W} stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            {reduced ? null : (
              <>
                <line ref={frontA} x1="0" x2="0" y1="14" y2="52" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
                <line ref={frontB} x1="0" x2="0" y1="14" y2="52" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
              </>
            )}
          </g>
        </svg>
        <span className="mono absolute left-3 top-[1.55rem] text-[0.56rem] leading-none text-[var(--scope-ink-2)]" aria-hidden="true">
          H
        </span>
        <span className="mono absolute left-3 top-[3.1rem] text-[0.56rem] leading-none text-[var(--scope-ink-2)]" aria-hidden="true">
          L
        </span>
        {(['A', 'T', 'B'] as NodeId[]).map((id) => {
          const on = !!seg && seg.txers.includes(id);
          return (
            <span
              key={id}
              className="mono absolute top-1 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap text-[0.66rem]"
              style={{ left: `${TAP[id] * 100}%` }}
            >
              <span className="h-2 w-2 rounded-[2px]" style={{ background: NODE_COLOR[id], opacity: on ? 1 : 0.55 }} aria-hidden="true" />
              {NODE_NAME[id]}
            </span>
          );
        })}
        <span className="mono absolute bottom-1 right-3 text-[0.56rem] text-[var(--scope-ink-2)]">120 Ω each end</span>
      </div>
    </div>
  );
}
