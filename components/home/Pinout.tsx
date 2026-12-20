'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ncFlag, ports, type Pin, type Port } from '@/content/site';
import { cn } from '@/lib/cn';

/**
 * Skills as an IC pinout. Four ports of ten pins. Hover, focus or arrow-key
 * through the pins; pins that share a project with the selected one light up
 * as well. One pin is marked NC.
 */

type Placed = Pin & { port: Port; idx: number; number: number; x: number; y: number; side: Port['side']; key: string };

const C = 380; // centre x
const CY = 290; // centre y
const B = 250; // body size
const PITCH = 22;
const LEG = 18;

function place(): Placed[] {
  const out: Placed[] = [];
  const order: Port['side'][] = ['left', 'bottom', 'right', 'top'];
  order.forEach((side, si) => {
    const port = ports.find((p) => p.side === side)!;
    port.pins.forEach((pin, i) => {
      const off = (i - 4.5) * PITCH;
      let x = 0;
      let y = 0;
      if (side === 'left') ((x = C - B / 2), (y = CY + off));
      if (side === 'bottom') ((x = C + off), (y = CY + B / 2));
      if (side === 'right') ((x = C + B / 2), (y = CY - off));
      if (side === 'top') ((x = C - off), (y = CY - B / 2));
      out.push({ ...pin, port, idx: i, number: si * 10 + i + 1, x, y, side, key: `${port.id}${i}` });
    });
  });
  return out;
}

export function Pinout() {
  const pins = useMemo(place, []);
  const [sel, setSel] = useState(2); // UART, a good first pin
  const [probedNc, setProbedNc] = useState(false);
  const refs = useRef<(SVGGElement | null)[]>([]);
  const box = useRef<HTMLDivElement>(null);
  // Boot: on first view the pins light in order, port by port, then settle.
  const [boot, setBoot] = useState(-1);
  const [protest, setProtest] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        let n = 0;
        const step = () => {
          setBoot(n);
          n += 1;
          if (n <= pins.length + 4) id = window.setTimeout(step, 32);
          else setBoot(-1);
        };
        step();
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => (io.disconnect(), window.clearTimeout(id));
  }, [pins.length]);
  const probeNc = () => (setProbedNc(true), setProtest((p) => p + 1));
  const current = pins[sel];

  const related = useMemo(() => {
    const uses = new Set((current.uses ?? []).map((u) => u.split(' (')[0]));
    return new Set(pins.filter((p, i) => i !== sel && (p.uses ?? []).some((u) => uses.has(u.split(' (')[0]))).map((p) => p.key));
  }, [current, pins, sel]);

  const move = (to: number) => {
    const n = (to + pins.length) % pins.length;
    setSel(n);
    refs.current[n]?.focus();
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (['ArrowDown', 'ArrowRight'].includes(e.key)) (e.preventDefault(), move(i + 1));
    else if (['ArrowUp', 'ArrowLeft'].includes(e.key)) (e.preventDefault(), move(i - 1));
    else if (e.key === 'Home') (e.preventDefault(), move(0));
    else if (e.key === 'End') (e.preventDefault(), move(pins.length - 1));
    else if ((e.key === 'Enter' || e.key === ' ') && pins[i].nc) (e.preventDefault(), probeNc());
  };

  const chip = (compact: boolean) => (
    <svg
      viewBox={compact ? `${C - B / 2 - LEG - 34} ${CY - B / 2 - LEG - 34} ${B + 2 * (LEG + 34)} ${B + 2 * (LEG + 34)}` : '120 34 520 512'}
      className="w-full"
      role="group"
      aria-label="Skills pinout. Use arrow keys to move between pins."
    >
      {/* body */}
      <rect x={C - B / 2} y={CY - B / 2} width={B} height={B} rx="10" fill="#15191b" stroke="#2a3134" strokeWidth="1.5" />
      <rect x={C - B / 2 + 8} y={CY - B / 2 + 8} width={B - 16} height={B - 16} rx="6" fill="none" stroke="#0d1012" strokeWidth="1" />
      <circle cx={C - B / 2 + 24} cy={CY - B / 2 + 24} r="7" fill="#0b0e0f" stroke="#2a3134" strokeWidth="1" />
      <text
        x={C}
        y={CY - 14}
        textAnchor="middle"
        fill="#8a9496"
        fontSize={compact && current.name.length > 12 ? 15 : 20}
        fontWeight="800"
        style={{ fontVariationSettings: "'wdth' 125" }}
      >
        {compact ? (current.nc ? 'NC' : current.name.toUpperCase()) : 'GAUTHAM SAI'}
      </text>
      <text x={C} y={CY + 12} textAnchor="middle" fill="#8a9496" opacity="0.7" fontSize="13.5" fontFamily="var(--font-mono)">
        HWSEC-40 QFP
      </text>
      <text x={C} y={CY + 30} textAnchor="middle" fill="#8a9496" opacity="0.5" fontSize="13.5" fontFamily="var(--font-mono)">
        KL 2024
      </text>
      {/* port labels inside the body edges */}
      {ports.map((p) => {
        const t = {
          left: { x: C - B / 2 + 14, y: CY + 4, r: -90 },
          right: { x: C + B / 2 - 14, y: CY + 4, r: 90 },
          top: { x: C, y: CY - B / 2 + 22, r: 0 },
          bottom: { x: C, y: CY + B / 2 - 14, r: 0 },
        }[p.side];
        return (
          <text
            key={p.id}
            x={t.x}
            y={t.y}
            transform={t.r ? `rotate(${t.r} ${t.x} ${t.y})` : undefined}
            textAnchor="middle"
            fill="#8a9496"
            opacity="0.55"
            fontSize="13.5"
            fontFamily="var(--font-mono)"
          >
            {p.id} {p.label.toLowerCase()}
          </text>
        );
      })}

      {pins.map((p, i) => {
        const lit = boot >= 0 && i <= boot && i > boot - 4;
        const on = i === sel || lit;
        const rel = related.has(p.key);
        const horiz = p.side === 'left' || p.side === 'right';
        const dir = p.side === 'left' || p.side === 'top' ? -1 : 1;
        const leg = horiz
          ? { x: p.side === 'left' ? p.x - LEG : p.x, y: p.y - 4, w: LEG, h: 8 }
          : { x: p.x - 4, y: p.side === 'top' ? p.y - LEG : p.y, w: 8, h: LEG };
        const lx = horiz ? p.x + dir * (LEG + 8) : p.x;
        const ly = horiz ? p.y + 4 : p.y + dir * (LEG + 8);
        const rot = horiz ? undefined : `rotate(-90 ${lx} ${ly})`;
        const anchor = horiz ? (p.side === 'left' ? 'end' : 'start') : p.side === 'top' ? 'start' : 'end';
        return (
          <g
            key={p.key}
            ref={(n) => {
              refs.current[i] = n;
            }}
            role="button"
            tabIndex={on ? 0 : -1}
            aria-label={`Pin ${p.number}, ${p.port.id}${p.idx}: ${p.nc ? 'not connected' : p.name}`}
            aria-pressed={on}
            onMouseEnter={() => !compact && setSel(i)}
            onFocus={() => setSel(i)}
            onClick={() => (setSel(i), p.nc && probeNc())}
            onKeyDown={(e) => onKey(e, i)}
            className={cn('pin cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-signal', lit && 'pin-lit')}
            data-protest={p.nc && protest ? (protest % 2 ? 'a' : 'b') : undefined}
          >
            <rect
              x={leg.x}
              y={leg.y}
              width={leg.w}
              height={leg.h}
              rx="1"
              fill={on ? 'var(--signal)' : rel ? 'var(--copper)' : 'var(--rule-strong)'}
              stroke="transparent"
              strokeWidth="2"
              className="transition-[fill] duration-150"
            />
            {/* bigger invisible hit area */}
            <rect
              x={horiz ? (p.side === 'left' ? p.x - 120 : p.x) : p.x - PITCH / 2}
              y={horiz ? p.y - PITCH / 2 : p.side === 'top' ? p.y - 120 : p.y}
              width={horiz ? 120 : PITCH}
              height={horiz ? PITCH : 120}
              fill="transparent"
            />
            <text
              x={lx}
              y={ly}
              transform={rot}
              textAnchor={anchor}
              dominantBaseline={horiz ? undefined : 'middle'}
              fontSize={compact ? 13 : 12.5}
              fontWeight={on ? 700 : 500}
              fill={on ? 'var(--signal)' : rel ? 'var(--copper)' : p.nc ? 'var(--ink-3)' : 'var(--ink)'}
              className="transition-[fill] duration-150"
            >
              {compact ? `${p.port.id}${p.idx}` : p.name}
            </text>
          </g>
        );
      })}
    </svg>
  );

  return (
    <div ref={box} className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-center">
      <div className="mx-auto w-full max-w-[20rem] md:hidden">{chip(true)}</div>
      <div className="hidden md:block">{chip(false)}</div>

      {/* Detail panel (desktop) */}
      <div aria-live="polite">
        <div className="rounded-[8px] border border-rule-strong bg-bg-2 p-5 shadow-[var(--shadow-1)]">
          <p className="mono text-[0.75rem] text-ink-3">
            Pin {current.number}{' '}
            <span className="text-signal">
              {current.port.id}
              {current.idx}
            </span>{' '}
            {current.port.label}
          </p>
          <p className="wide mt-2 text-[2rem] font-[800] leading-none tracking-[-0.02em]">{current.nc ? 'NC' : current.name}</p>
          {current.nc ? (
            <div className="mt-4 text-[0.9375rem] text-ink-2">
              <p>No connect. Leave floating. Do not probe.</p>
              {probedNc ? (
                <p className="mono mt-3 break-all rounded-[4px] bg-[var(--scope-bg)] p-2.5 text-[0.75rem] text-[var(--ch-uart)]">
                  {ncFlag}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => probeNc()}
                  className="mt-3 min-h-11 rounded-full border border-rule-strong px-4 text-[0.9375rem] font-semibold hover:border-signal hover:text-signal"
                >
                  Probe it anyway
                </button>
              )}
            </div>
          ) : current.uses?.length ? (
            <>
              <p className="mt-4 text-[0.9375rem] text-ink-3">Used in</p>
              <ul className="mt-1 space-y-1 text-[1.0625rem]">
                {current.uses.map((u) => (
                  <li key={u} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-copper" aria-hidden="true" />
                    {u}
                  </li>
                ))}
              </ul>
              {related.size ? <p className="mt-4 text-[0.9375rem] text-ink-3">Copper pins share a project with this one.</p> : null}
            </>
          ) : (
            <p className="mt-4 text-[0.9375rem] text-ink-2">On the résumé. No write-up on this site yet.</p>
          )}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <p className="mr-auto text-[0.9375rem] text-ink-3">
            <span className="cue-fine">Hover a pin, or focus the chip and use the arrow keys.</span>
            <span className="cue-touch">Tap a pin, or step through them.</span>
          </p>
          <button
            type="button"
            className="btn-line md:hidden"
            onClick={() => setSel((sel + pins.length - 1) % pins.length)}
            aria-label="Previous pin"
          >
            ←
          </button>
          <button type="button" className="btn-line md:hidden" onClick={() => setSel((sel + 1) % pins.length)} aria-label="Next pin">
            →
          </button>
        </div>
      </div>
    </div>
  );
}
