'use client';

import { useMemo, useRef, useState } from 'react';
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
      if (side === 'left') (x = C - B / 2), (y = CY + off);
      if (side === 'bottom') (x = C + off), (y = CY + B / 2);
      if (side === 'right') (x = C + B / 2), (y = CY - off);
      if (side === 'top') (x = C - off), (y = CY - B / 2);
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
  const current = pins[sel];

  const related = useMemo(() => {
    const uses = new Set((current.uses ?? []).map((u) => u.split(' (')[0]));
    return new Set(
      pins.filter((p, i) => i !== sel && (p.uses ?? []).some((u) => uses.has(u.split(' (')[0]))).map((p) => p.key),
    );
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
    else if ((e.key === 'Enter' || e.key === ' ') && pins[i].nc) (e.preventDefault(), setProbedNc(true));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-center">
      <div className="hidden md:block">
        <svg viewBox="120 34 520 512" className="w-full" role="group" aria-label="Skills pinout. Use arrow keys to move between pins.">
          {/* body */}
          <rect x={C - B / 2} y={CY - B / 2} width={B} height={B} rx="10" fill="var(--ink)" />
          <circle cx={C - B / 2 + 22} cy={CY - B / 2 + 22} r="7" fill="var(--bg)" opacity="0.9" />
          <text x={C} y={CY - 14} textAnchor="middle" fill="var(--bg)" fontSize="20" fontWeight="800" style={{ fontVariationSettings: "'wdth' 125" }}>
            GAUTHAM SAI
          </text>
          <text x={C} y={CY + 12} textAnchor="middle" fill="var(--bg)" opacity="0.7" fontSize="11" fontFamily="var(--font-mono)">
            HWSEC-40 QFP
          </text>
          <text x={C} y={CY + 30} textAnchor="middle" fill="var(--bg)" opacity="0.5" fontSize="10" fontFamily="var(--font-mono)">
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
                fill="var(--bg)"
                opacity="0.55"
                fontSize="10"
                fontFamily="var(--font-mono)"
              >
                {p.id} {p.label.toLowerCase()}
              </text>
            );
          })}

          {pins.map((p, i) => {
            const on = i === sel;
            const rel = related.has(p.key);
            const horiz = p.side === 'left' || p.side === 'right';
            const dir = p.side === 'left' || p.side === 'top' ? -1 : 1;
            const leg = horiz ? { x: p.side === 'left' ? p.x - LEG : p.x, y: p.y - 4, w: LEG, h: 8 } : { x: p.x - 4, y: p.side === 'top' ? p.y - LEG : p.y, w: 8, h: LEG };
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
                onMouseEnter={() => setSel(i)}
                onFocus={() => setSel(i)}
                onClick={() => (setSel(i), p.nc && setProbedNc(true))}
                onKeyDown={(e) => onKey(e, i)}
                className="cursor-pointer outline-none [&:focus-visible>rect:first-child]:stroke-signal"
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
                  fontSize="12.5"
                  fontWeight={on ? 700 : 500}
                  fill={on ? 'var(--signal)' : rel ? 'var(--copper)' : p.nc ? 'var(--ink-3)' : 'var(--ink)'}
                  className="transition-[fill] duration-150"
                >
                  {p.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Detail panel (desktop) */}
      <div className="hidden md:block" aria-live="polite">
        <div className="rounded-[8px] border border-rule-strong bg-bg-2 p-5 shadow-[var(--shadow-1)]">
          <p className="mono text-[0.72rem] text-ink-3">
            Pin {current.number} <span className="text-signal">{current.port.id}{current.idx}</span> {current.port.label}
          </p>
          <p className="wide mt-2 text-[2rem] font-[800] leading-none tracking-[-0.02em]">{current.nc ? 'NC' : current.name}</p>
          {current.nc ? (
            <div className="mt-4 text-[0.92rem] text-ink-2">
              <p>No connect. Leave floating. Do not probe.</p>
              {probedNc ? (
                <p className="mono mt-3 break-all rounded-[4px] bg-[var(--scope-bg)] p-2.5 text-[0.75rem] text-[var(--ch-uart)]">{ncFlag}</p>
              ) : (
                <button type="button" onClick={() => setProbedNc(true)} className="mt-3 min-h-11 rounded-full border border-rule-strong px-4 text-[0.85rem] font-semibold hover:border-signal hover:text-signal">
                  Probe it anyway
                </button>
              )}
            </div>
          ) : current.uses?.length ? (
            <>
              <p className="mt-4 text-[0.8rem] text-ink-3">Used in</p>
              <ul className="mt-1 space-y-1 text-[0.95rem]">
                {current.uses.map((u) => (
                  <li key={u} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-copper" aria-hidden="true" />
                    {u}
                  </li>
                ))}
              </ul>
              {related.size ? <p className="mt-4 text-[0.8rem] text-ink-3">Copper pins share a project with this one.</p> : null}
            </>
          ) : (
            <p className="mt-4 text-[0.92rem] text-ink-2">On the résumé. No write-up on this site yet.</p>
          )}
        </div>
        <p className="mt-3 text-[0.8rem] text-ink-3">Hover a pin, or focus the chip and use the arrow keys.</p>
      </div>

      {/* Phones: the pin function table */}
      <div className="space-y-8 md:hidden">
        {ports.map((p) => (
          <div key={p.id}>
            <p className="flex items-baseline gap-2 border-b border-rule-strong pb-1.5">
              <span className="mono text-[0.72rem] text-signal">{p.id}</span>
              <span className="font-semibold">{p.label}</span>
            </p>
            <ul>
              {p.pins.map((pin, i) => (
                <li key={pin.name} className="flex items-baseline gap-3 border-b border-rule py-2 text-[0.92rem]">
                  <span className="mono w-8 shrink-0 text-[0.68rem] text-ink-3">{p.id}{i}</span>
                  <span className="w-28 shrink-0 font-medium">{pin.name}</span>
                  <span className="min-w-0 text-[0.82rem] leading-snug text-ink-2">
                    {pin.nc ? (
                      probedNc ? (
                        <span className="mono break-all text-[0.72rem] text-signal">{ncFlag}</span>
                      ) : (
                        <button type="button" className="min-h-8 underline underline-offset-2" onClick={() => setProbedNc(true)}>
                          not connected. probe?
                        </button>
                      )
                    ) : (
                      pin.uses?.join(', ')
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
